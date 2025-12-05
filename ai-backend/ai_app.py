from datetime import datetime
from typing import List, Optional

import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

app = FastAPI(title="KasirCerdas AI Service (ML)")


# ---------- MODELS (Pydantic) ----------

class ProductStat(BaseModel):
    id: str
    name: str
    total_sold: int
    last_sold_at: Optional[datetime] = None
    stock: int
    margin: float = 0.0
    status: str = "active"


class ProductRecommendation(BaseModel):
    id: str
    name: str
    action: str  # keep / promote / pause
    reason: str


class RecommendationRequest(BaseModel):
    products: List[ProductStat]


class RecommendationResponse(BaseModel):
    recommendations: List[ProductRecommendation]


# ---------- ML SETUP ----------

LABEL_KEEP = 0
LABEL_PROMOTE = 1
LABEL_PAUSE = 2

LABEL_TO_ACTION = {
    LABEL_KEEP: "keep",
    LABEL_PROMOTE: "promote",
    LABEL_PAUSE: "pause",
}


def rule_label(total_sold: int, days_since_last: int, stock: int, margin: float) -> int:
    """
    Aturan bisnis sederhana untuk bikin label.
    Kita pakai untuk generate dataset sintetis melatih model RandomForest.
    """
    if total_sold == 0 and stock > 0:
        return LABEL_PAUSE
    if total_sold > 0 and days_since_last > 30:
        return LABEL_PAUSE
    if total_sold > 0 and stock <= 2:
        return LABEL_PROMOTE
    if total_sold > 0 and margin >= 0:
        return LABEL_PROMOTE
    return LABEL_KEEP


def generate_synthetic_data(n_samples: int = 1500):
    X = []
    y = []

    for _ in range(n_samples):
        total_sold = np.random.randint(0, 200)
        days_since_last = np.random.randint(0, 90)
        stock = np.random.randint(0, 200)
        margin = float(np.random.uniform(-5000, 50000))

        label = rule_label(total_sold, days_since_last, stock, margin)
        X.append([total_sold, days_since_last, stock, margin])
        y.append(label)

    return np.array(X, dtype=float), np.array(y, dtype=int)


def build_model():
    X, y = generate_synthetic_data()

    model = Pipeline(
        [
            ("scaler", StandardScaler()),
            (
                "rf",
                RandomForestClassifier(
                    n_estimators=80,
                    max_depth=6,
                    random_state=42,
                ),
            ),
        ]
    )
    model.fit(X, y)
    print("Model RandomForest untuk rekomendasi produk sudah dilatih.")
    return model


MODEL = build_model()


def build_reason(p: ProductStat, label: int, days_since_last: int) -> str:
    """
    Penjelasan human-friendly untuk rekomendasi.
    """
    if label == LABEL_PROMOTE:
        if p.total_sold > 0 and p.stock <= 2:
            return (
                "Produk laris tetapi stok menipis. Disarankan menambah stok dan "
                "dipromosikan lebih agresif."
            )
        return (
            "Produk cukup sering terjual dan margin tidak negatif. "
            "Disarankan untuk dipromosikan atau diberi stok lebih."
        )

    if label == LABEL_PAUSE:
        if p.total_sold == 0:
            return (
                "Produk belum pernah terjual meskipun sudah tersedia. "
                "Pertimbangkan untuk stop sementara, ganti kemasan, atau bundling promo."
            )
        if days_since_last > 30:
            return (
                f"Produk pernah terjual ({p.total_sold}x) namun tidak laku lagi "
                f"dalam {days_since_last} hari terakhir. Pertimbangkan untuk dihentikan "
                "sementara atau lakukan evaluasi strategi."
            )
        return "Penjualan sangat rendah, disarankan dipertimbangkan untuk di-pause."

    # LABEL_KEEP
    return (
        "Penjualan cukup stabil dan stok tidak terlalu menipis. "
        "Produk aman untuk tetap dijual seperti biasa."
    )


# ---------- ENDPOINT ----------

@app.post("/recommend-products", response_model=RecommendationResponse)
def recommend_products(payload: RecommendationRequest):
    if not payload.products:
        return RecommendationResponse(recommendations=[])

    now = datetime.utcnow()
    features = []
    metas: List[ProductStat] = []
    days_list: List[int] = []

    for p in payload.products:
        if p.last_sold_at is None:
            days_since_last = 999  # artinya belum pernah terjual / sangat lama
        else:
            days_since_last = (now - p.last_sold_at).days

        features.append([p.total_sold, days_since_last, p.stock, p.margin])
        metas.append(p)
        days_list.append(days_since_last)

    X = np.array(features, dtype=float)
    labels = MODEL.predict(X)

    recs: List[ProductRecommendation] = []
    for p, lbl, days in zip(metas, labels, days_list):
        action = LABEL_TO_ACTION[int(lbl)]
        reason = build_reason(p, int(lbl), days)
        recs.append(
            ProductRecommendation(
                id=p.id,
                name=p.name,
                action=action,
                reason=reason,
            )
        )

    return RecommendationResponse(recommendations=recs)
