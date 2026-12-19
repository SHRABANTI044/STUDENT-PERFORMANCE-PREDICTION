import csv
import hashlib
import hmac
import math
import os
import re
import secrets
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated, Any, Callable, Literal

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator
import psycopg
from psycopg.errors import UniqueViolation
from psycopg.rows import RowFactory, dict_row
from psycopg.types.json import Jsonb
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline


ROOT_DIR = Path(__file__).resolve().parents[1]
DATASET_PATH = ROOT_DIR / "ml" / "student_performance_dataset_1000_synthetic.csv"
FRONTEND_DIST_DIR = ROOT_DIR / "dist"
SESSION_COOKIE_NAME = "scholaris_session"
SESSION_LIFETIME = timedelta(days=7)
PASSWORD_HASH_ITERATIONS = 600_000
SESSION_COOKIE_SECURE = os.getenv("SESSION_COOKIE_SECURE", "false").lower() in {"1", "true", "yes"}
FEATURE_COLUMNS = (
    "semester",
    "previous_sgpa",
    "previous_cgpa",
    "previous_backlogs",
    "subjects_registered",
    "attendance_percentage",
    "average_study_hours_per_day",
    "weekly_study_hours",
    "study_consistency_score",
    "assignment_completion_percentage",
    "internal_marks_out_of_50",
    "assignment_marks_out_of_20",
    "practical_marks_out_of_30",
    "quiz_average_percentage",
)


class StudentInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    student_reference: Annotated[str | None, Field(max_length=80)] = None
    semester: Annotated[int, Field(ge=1, le=8)]
    previous_sgpa: Annotated[float, Field(ge=0, le=10)]
    previous_cgpa: Annotated[float, Field(ge=0, le=10)]
    previous_backlogs: Annotated[int, Field(ge=0, le=20)]
    subjects_registered: Annotated[int, Field(ge=1, le=20)]
    attendance_percentage: Annotated[float, Field(ge=0, le=100)]
    average_study_hours_per_day: Annotated[float, Field(ge=0, le=24)]
    weekly_study_hours: Annotated[float, Field(ge=0, le=168)]
    study_consistency_score: Annotated[float, Field(ge=0, le=100)]
    assignment_completion_percentage: Annotated[float, Field(ge=0, le=100)]
    internal_marks_out_of_50: Annotated[float, Field(ge=0, le=50)]
    assignment_marks_out_of_20: Annotated[float, Field(ge=0, le=20)]
    practical_marks_out_of_30: Annotated[float, Field(ge=0, le=30)]
    quiz_average_percentage: Annotated[float, Field(ge=0, le=100)]


class SignupInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(min_length=2, max_length=120)]
    email: Annotated[str, Field(min_length=5, max_length=254)]
    password: Annotated[str, Field(min_length=12, max_length=128)]

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 2:
            raise ValueError("Name must contain at least 2 non-space characters")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class LoginInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Annotated[str, Field(min_length=5, max_length=254)]
    password: Annotated[str, Field(min_length=1, max_length=128)]

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class AuthenticatedUser(BaseModel):
    id: int
    name: str
    email: str


class PredictionOutput(BaseModel):
    predicted_outcome: Literal["Pass", "Fail"]
    pass_probability: float
    fail_probability: float
    risk_band: Literal["On track", "Watch", "Needs support"]
    model: str
    dataset_records: int
    training_records: int


class PredictionHistoryItem(BaseModel):
    id: int
    student_reference: str
    prediction_date: str
    predicted_outcome: Literal["Pass", "Fail"]
    pass_probability: float
    fail_probability: float
    risk_band: Literal["On track", "Watch", "Needs support"]
    model: str


class PredictionDetail(PredictionHistoryItem):
    input_features: dict[str, int | float]
    dataset_records: int
    training_records: int


class OutcomeShare(BaseModel):
    outcome: Literal["Pass", "Fail"]
    count: int
    share: float


class PerformanceBin(BaseModel):
    label: str
    total: int
    passed: int
    failed: int
    pass_rate: float


class DistributionBin(BaseModel):
    label: str
    count: int


class PerformanceAnalytics(BaseModel):
    dataset_records: int
    outcome_distribution: list[OutcomeShare]
    attendance_vs_outcome: list[PerformanceBin]
    cgpa_distribution: list[DistributionBin]
    study_hours_vs_outcome: list[PerformanceBin]
    backlogs_vs_outcome: list[PerformanceBin]
    semester_trends: list[PerformanceBin]


def group_performance(
    records: list[dict[str, float | int]],
    feature: str,
    labels: list[str],
    label_for_value: Callable[[float], str],
) -> list[PerformanceBin]:
    totals = {label: [0, 0] for label in labels}
    for record in records:
        value = float(record[feature])
        if not math.isfinite(value):
            continue
        label = label_for_value(value)
        if label not in totals:
            continue
        totals[label][0] += 1
        totals[label][1] += int(record["passed"])

    return [
        PerformanceBin(
            label=label,
            total=totals[label][0],
            passed=totals[label][1],
            failed=totals[label][0] - totals[label][1],
            pass_rate=totals[label][1] / totals[label][0] if totals[label][0] else 0,
        )
        for label in labels
    ]


def range_grouping(labels: list[str], upper_bounds: list[float]) -> Callable[[float], str]:
    def label_for_value(value: float) -> str:
        for label, upper_bound in zip(labels, upper_bounds):
            if value < upper_bound:
                return label
        return labels[-1]

    return label_for_value


def build_performance_analytics(records: list[dict[str, float | int]]) -> PerformanceAnalytics:
    record_count = len(records)
    pass_count = sum(int(record["passed"]) for record in records)

    attendance_labels = ["<50%", "50–59%", "60–69%", "70–79%", "80–89%", "90–100%"]
    attendance = group_performance(
        records,
        "attendance_percentage",
        attendance_labels,
        range_grouping(attendance_labels, [50, 60, 70, 80, 90, 101]),
    )

    cgpa_labels = ["0–1.9", "2–3.9", "4–5.9", "6–7.9", "8–10"]
    cgpa_groups = group_performance(
        records,
        "previous_cgpa",
        cgpa_labels,
        range_grouping(cgpa_labels, [2, 4, 6, 8, 10.01]),
    )

    study_labels = ["<5", "5–9", "10–14", "15–19", "20–24", "25–29", "30–34", "35–39", "40+"]
    study_hours = group_performance(
        records,
        "weekly_study_hours",
        study_labels,
        range_grouping(study_labels, [5, 10, 15, 20, 25, 30, 35, 40, math.inf]),
    )

    backlog_labels = sorted({str(int(record["previous_backlogs"])) for record in records})
    backlogs = group_performance(
        records,
        "previous_backlogs",
        backlog_labels,
        lambda value: str(int(value)),
    )

    semester_labels = sorted({str(int(record["semester"])) for record in records}, key=int)
    semesters = group_performance(
        records,
        "semester",
        semester_labels,
        lambda value: str(int(value)),
    )

    return PerformanceAnalytics(
        dataset_records=record_count,
        outcome_distribution=[
            OutcomeShare(outcome="Pass", count=pass_count, share=pass_count / record_count),
            OutcomeShare(outcome="Fail", count=record_count - pass_count, share=(record_count - pass_count) / record_count),
        ],
        attendance_vs_outcome=attendance,
        cgpa_distribution=[
            DistributionBin(label=group.label, count=group.total)
            for group in cgpa_groups
        ],
        study_hours_vs_outcome=study_hours,
        backlogs_vs_outcome=backlogs,
        semester_trends=semesters,
    )


def initialize_history_database() -> None:
    with database_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_salt TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                password_iterations INTEGER NOT NULL,
                created_at TIMESTAMPTZ NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS auth_sessions (
                token_hash TEXT PRIMARY KEY,
                user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at TIMESTAMPTZ NOT NULL,
                created_at TIMESTAMPTZ NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS prediction_history (
                id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
                user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
                student_reference TEXT NOT NULL,
                prediction_date TIMESTAMPTZ NOT NULL,
                predicted_outcome TEXT NOT NULL,
                pass_probability DOUBLE PRECISION NOT NULL,
                fail_probability DOUBLE PRECISION NOT NULL,
                risk_band TEXT NOT NULL,
                model TEXT NOT NULL,
                input_features JSONB NOT NULL,
                dataset_records INTEGER NOT NULL,
                training_records INTEGER NOT NULL
            )
            """
        )
        connection.execute(
            """
            ALTER TABLE prediction_history
            ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE
            """
        )


def database_connection() -> psycopg.Connection[Any]:
    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        raise RuntimeError(
            "DATABASE_URL is required. Set it to the Supabase PostgreSQL connection string."
        )
    row_factory: RowFactory[Any] = dict_row
    return psycopg.connect(
        database_url,
        row_factory=row_factory,
        prepare_threshold=None,
        connect_timeout=10,
        sslmode="require",
    )


def password_digest(
    password: str,
    salt: bytes,
    iterations: int = PASSWORD_HASH_ITERATIONS,
) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
    ).hex()


def verify_password(
    password: str,
    salt_hex: str,
    expected_digest: str,
    iterations: int = PASSWORD_HASH_ITERATIONS,
) -> bool:
    try:
        salt = bytes.fromhex(salt_hex)
    except ValueError:
        return False
    actual_digest = password_digest(password, salt, iterations)
    return hmac.compare_digest(actual_digest, expected_digest)


def issue_session(connection: psycopg.Connection[Any], user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    connection.execute(
        "DELETE FROM auth_sessions WHERE expires_at <= %s",
        (now,),
    )
    connection.execute(
        """
        INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at)
        VALUES (%s, %s, %s, %s)
        """,
        (
            hashlib.sha256(token.encode("utf-8")).hexdigest(),
            user_id,
            now + SESSION_LIFETIME,
            now,
        ),
    )
    return token


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        httponly=True,
        secure=SESSION_COOKIE_SECURE,
        samesite="lax",
        path="/api",
    )


def timestamp_string(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def get_current_user(request: Request) -> AuthenticatedUser:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Sign in to access the workspace")

    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    with database_connection() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.name, users.email
            FROM auth_sessions
            JOIN users ON users.id = auth_sessions.user_id
            WHERE auth_sessions.token_hash = %s AND auth_sessions.expires_at > %s
            """,
            (token_hash, now),
        ).fetchone()

    if row is None:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    return AuthenticatedUser(id=row["id"], name=row["name"], email=row["email"])


def get_optional_user(request: Request) -> AuthenticatedUser | None:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        return None

    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now(timezone.utc)
    with database_connection() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.name, users.email
            FROM auth_sessions
            JOIN users ON users.id = auth_sessions.user_id
            WHERE auth_sessions.token_hash = %s AND auth_sessions.expires_at > %s
            """,
            (token_hash, now),
        ).fetchone()

    if row is None:
        return None
    return AuthenticatedUser(id=row["id"], name=row["name"], email=row["email"])


def save_prediction(
    student: StudentInput,
    result: PredictionOutput,
    user_id: int | None,
) -> PredictionDetail:
    student_reference = (student.student_reference or "").strip()
    prediction_date = datetime.now(timezone.utc)
    input_features = {column: getattr(student, column) for column in FEATURE_COLUMNS}

    with database_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO prediction_history (
                user_id, student_reference, prediction_date, predicted_outcome,
                pass_probability, fail_probability, risk_band, model,
                input_features, dataset_records, training_records
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (
                user_id,
                student_reference,
                prediction_date,
                result.predicted_outcome,
                result.pass_probability,
                result.fail_probability,
                result.risk_band,
                result.model,
                Jsonb(input_features),
                result.dataset_records,
                result.training_records,
            ),
        )
        inserted = cursor.fetchone()
        if inserted is None:
            raise RuntimeError("Could not retrieve the saved prediction ID")
        prediction_id = inserted["id"]
        if not student_reference:
            student_reference = f"STU-{prediction_id:06d}"
            connection.execute(
                "UPDATE prediction_history SET student_reference = %s WHERE id = %s",
                (student_reference, prediction_id),
            )

    return PredictionDetail(
        id=prediction_id,
        student_reference=student_reference,
        prediction_date=timestamp_string(prediction_date),
        predicted_outcome=result.predicted_outcome,
        pass_probability=result.pass_probability,
        fail_probability=result.fail_probability,
        risk_band=result.risk_band,
        model=result.model,
        input_features=input_features,
        dataset_records=result.dataset_records,
        training_records=result.training_records,
    )


def history_item_from_row(row: dict[str, Any]) -> PredictionHistoryItem:
    return PredictionHistoryItem(
        id=row["id"],
        student_reference=row["student_reference"],
        prediction_date=timestamp_string(row["prediction_date"]),
        predicted_outcome=row["predicted_outcome"],
        pass_probability=row["pass_probability"],
        fail_probability=row["fail_probability"],
        risk_band=row["risk_band"],
        model=row["model"],
    )


class TrainedPredictor:
    def __init__(self) -> None:
        if not DATASET_PATH.is_file():
            raise FileNotFoundError(f"Training dataset not found: {DATASET_PATH}")

        with DATASET_PATH.open(newline="", encoding="utf-8-sig") as dataset_file:
            reader = csv.DictReader(dataset_file)
            required_columns = set(FEATURE_COLUMNS) | {"passed"}
            available_columns = set(reader.fieldnames or ())
            missing_columns = required_columns - available_columns
            if missing_columns:
                raise ValueError(f"Training dataset is missing columns: {sorted(missing_columns)}")

            features: list[list[float]] = []
            targets: list[int] = []
            dataset_rows: list[dict[str, float | int]] = []
            for row_number, row in enumerate(reader, start=2):
                try:
                    feature_row = {
                        column: float(row[column]) if row[column].strip() else math.nan
                        for column in FEATURE_COLUMNS
                    }
                    target = int(row["passed"])
                except (AttributeError, ValueError) as error:
                    raise ValueError(f"Invalid training data on CSV row {row_number}") from error

                if target not in (0, 1):
                    raise ValueError(f"Invalid target on CSV row {row_number}: expected 0 or 1")
                features.append([feature_row[column] for column in FEATURE_COLUMNS])
                targets.append(target)
                dataset_rows.append({**feature_row, "passed": target})

        if not features:
            raise ValueError("Training dataset contains no student records")

        train_features, _, train_targets, _ = train_test_split(
            features,
            targets,
            test_size=0.20,
            random_state=42,
            stratify=targets,
        )

        self.pipeline = Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=500,
                    max_depth=10,
                    min_samples_split=10,
                    min_samples_leaf=2,
                    max_features="sqrt",
                    random_state=42,
                ),
            ),
        ])
        self.pipeline.fit(train_features, train_targets)
        self.dataset_records = len(features)
        self.training_records = len(train_features)
        self.analytics = build_performance_analytics(dataset_rows)

    def predict(self, student: StudentInput) -> PredictionOutput:
        row = [[getattr(student, column) for column in FEATURE_COLUMNS]]
        classifier = self.pipeline.named_steps["model"]
        probabilities = self.pipeline.predict_proba(row)[0]
        classes = list(classifier.classes_)
        pass_probability = float(probabilities[classes.index(1)])
        fail_probability = float(probabilities[classes.index(0)])
        predicted_class = int(self.pipeline.predict(row)[0])

        if pass_probability >= 0.8:
            risk_band = "On track"
        elif pass_probability >= 0.5:
            risk_band = "Watch"
        else:
            risk_band = "Needs support"

        return PredictionOutput(
            predicted_outcome="Pass" if predicted_class == 1 else "Fail",
            pass_probability=pass_probability,
            fail_probability=fail_probability,
            risk_band=risk_band,
            model="Random Forest",
            dataset_records=self.dataset_records,
            training_records=self.training_records,
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_history_database()
    app.state.predictor = TrainedPredictor()
    yield


app = FastAPI(title="Student Performance Prediction API", lifespan=lifespan)


@app.post("/api/auth/signup", response_model=AuthenticatedUser, status_code=201)
def signup(credentials: SignupInput, response: Response) -> AuthenticatedUser:
    salt = secrets.token_bytes(16)
    password_hash = password_digest(credentials.password, salt)

    try:
        with database_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO users (name, email, password_salt, password_hash, password_iterations, created_at)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id
                """,
                (
                    credentials.name,
                    credentials.email,
                    salt.hex(),
                    password_hash,
                    PASSWORD_HASH_ITERATIONS,
                    datetime.now(timezone.utc),
                ),
            )
            inserted = cursor.fetchone()
            if inserted is None:
                raise RuntimeError("Could not retrieve the new account ID")
            user_id = inserted["id"]
            token = issue_session(connection, user_id)
    except UniqueViolation as error:
        raise HTTPException(status_code=409, detail="An account with this email already exists") from error

    set_session_cookie(response, token)
    return AuthenticatedUser(id=user_id, name=credentials.name, email=credentials.email)


@app.post("/api/auth/login", response_model=AuthenticatedUser)
def login(credentials: LoginInput, response: Response) -> AuthenticatedUser:
    with database_connection() as connection:
        user = connection.execute(
            """
            SELECT id, name, email, password_salt, password_hash, password_iterations
            FROM users WHERE email = %s
            """,
            (credentials.email,),
        ).fetchone()

    password_matches = verify_password(
        credentials.password,
        user["password_salt"] if user else "00" * 16,
        user["password_hash"] if user else "00" * 32,
        user["password_iterations"] if user else PASSWORD_HASH_ITERATIONS,
    )
    if user is None or not password_matches:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    with database_connection() as connection:
        token = issue_session(connection, user["id"])
    set_session_cookie(response, token)
    return AuthenticatedUser(id=user["id"], name=user["name"], email=user["email"])


@app.get("/api/auth/me", response_model=AuthenticatedUser)
def current_session(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
    return user


@app.post("/api/auth/logout", status_code=204)
def logout(request: Request, response: Response) -> None:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if token:
        with database_connection() as connection:
            connection.execute(
                "DELETE FROM auth_sessions WHERE token_hash = %s",
                (hashlib.sha256(token.encode("utf-8")).hexdigest(),),
            )
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        secure=SESSION_COOKIE_SECURE,
        samesite="lax",
        path="/api",
    )


@app.get("/api/health")
def health(request: Request) -> dict[str, str]:
    if not hasattr(request.app.state, "predictor"):
        return {"status": "starting"}
    return {"status": "ready"}


@app.post("/api/predict", response_model=PredictionDetail)
def predict(
    student: StudentInput,
    request: Request,
    user: AuthenticatedUser | None = Depends(get_optional_user),
) -> PredictionDetail:
    predictor: TrainedPredictor = request.app.state.predictor
    return save_prediction(student, predictor.predict(student), user.id if user else None)


@app.get("/api/history", response_model=list[PredictionHistoryItem])
def prediction_history(
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
    user: AuthenticatedUser | None = Depends(get_optional_user),
) -> list[PredictionHistoryItem]:
    with database_connection() as connection:
        if user is not None:
            rows = connection.execute(
                "SELECT * FROM prediction_history WHERE user_id = %s ORDER BY id DESC LIMIT %s",
                (user.id, limit),
            ).fetchall()
        else:
            rows = connection.execute(
                "SELECT * FROM prediction_history WHERE user_id IS NULL ORDER BY id DESC LIMIT %s",
                (limit,),
            ).fetchall()
    return [history_item_from_row(row) for row in rows]


@app.get("/api/history/{prediction_id}", response_model=PredictionDetail)
def prediction_details(
    prediction_id: int,
    user: AuthenticatedUser | None = Depends(get_optional_user),
) -> PredictionDetail:
    with database_connection() as connection:
        if user is not None:
            row = connection.execute(
                "SELECT * FROM prediction_history WHERE id = %s AND user_id = %s",
                (prediction_id, user.id),
            ).fetchone()
        else:
            row = connection.execute(
                "SELECT * FROM prediction_history WHERE id = %s AND user_id IS NULL",
                (prediction_id,),
            ).fetchone()

    if row is None:
        raise HTTPException(status_code=404, detail="Prediction history entry not found")

    return PredictionDetail(
        **history_item_from_row(row).model_dump(),
        input_features=row["input_features"],
        dataset_records=row["dataset_records"],
        training_records=row["training_records"],
    )


@app.get("/api/analytics", response_model=PerformanceAnalytics)
def performance_analytics(request: Request) -> PerformanceAnalytics:
    predictor: TrainedPredictor = request.app.state.predictor
    return predictor.analytics


def resolve_frontend_file(requested_path: str) -> Path | None:
    if not FRONTEND_DIST_DIR.is_dir():
        return None
    dist_root = FRONTEND_DIST_DIR.resolve()
    candidate = (dist_root / requested_path).resolve()
    if candidate.is_file() and candidate.is_relative_to(dist_root):
        return candidate
    return None


@app.get("/", include_in_schema=False)
def serve_frontend_root():
    index_file = resolve_frontend_file("index.html")
    if index_file is None:
        return {"status": "ready", "message": "API is running. Build the frontend with npm run build."}
    return FileResponse(index_file)


@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str):
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not Found")
    asset_file = resolve_frontend_file(full_path)
    if asset_file is not None:
        return FileResponse(asset_file)
    index_file = resolve_frontend_file("index.html")
    if index_file is None:
        raise HTTPException(status_code=404, detail="Not Found")
    return FileResponse(index_file)
