# -*- coding: utf-8 -*-
"""单只场内 ETF：近5年每个交易日的 比价（收盘 / 250日前复权均线）序列及统计。

用法: python etf_ratio_history.py 510300
输出: {"code": "510300", "name": "...", "ma250": 4.615, "price": 4.08,
       "ratio": 0.884, "percentile": 62.3, "src": "em",
       "points": [{"d": "2022-01-04", "r": 0.9719}, ...]}
"""
import json
import sys

import easyquotation
import numpy as np
import pandas as pd

from etf_ma_ratio import N, YEARS, hist_em, hist_sina


def load_quote_and_hist(code):
    """返回 (名称, 现价, 日期, 前复权收盘, 数据源)。东财失败时回退新浪。"""
    try:
        dates, close = hist_em(code)
        src = "em"
    except Exception:
        dates, close = hist_sina(code)
        src = "sina"
    quote = easyquotation.use("sina").stocks([code])[code]
    return str(quote.get("name", "")).strip(), float(quote["now"]), dates, close, src


def ratio_window(dates, close):
    """返回 (最新MA250, 近5年每个交易日的比价 Series)。含除权前预热数据。"""
    s = pd.Series(np.asarray(close, dtype=float), index=pd.DatetimeIndex(dates))
    ma_series = s.rolling(N).mean()
    ma = float(ma_series.iloc[-1]) if pd.notna(ma_series.iloc[-1]) else float(s.mean())
    ratio_series = (s / ma_series).dropna()
    if ratio_series.empty:
        return ma, ratio_series
    cutoff = ratio_series.index[-1] - pd.DateOffset(years=YEARS)
    return ma, ratio_series[ratio_series.index >= cutoff]


def compute(code):
    name, price, dates, close, src = load_quote_and_hist(code)
    ma, window = ratio_window(dates, close)
    current = price / ma
    percentile = (
        round(float((window.to_numpy() <= current).mean() * 100), 1)
        if not window.empty
        else None
    )
    points = [
        {"d": d.strftime("%Y-%m-%d"), "r": round(float(r), 4)}
        for d, r in window.items()
    ]
    return {
        "code": code,
        "name": name,
        "ma250": round(ma, 3),
        "price": round(price, 3),
        "ratio": round(current, 3),
        "percentile": percentile,
        "src": src,
        "points": points,
    }


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    code = sys.argv[1].zfill(6)
    try:
        print(json.dumps(compute(code), ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"code": code, "error": str(e)}, ensure_ascii=False))
        sys.exit(1)
