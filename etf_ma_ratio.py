# -*- coding: utf-8 -*-
"""场内 ETF：实时价 / 250日前复权均线 比例，以及比价的近5年历史分位。

用法: python etf_ma_ratio.py 510300
输出: {"code": "510300", "name": "...", "ma250": 4.615, "price": 4.08,
       "ratio": 0.884, "percentile": 62.3, "src": "em"}
"""
import json
import sys

import akshare as ak
import easyquotation
import numpy as np
import pandas as pd

N = 250
YEARS = 5


def hist_em(code):
    """东方财富：前复权价（含分红、拆分），返回 (日期, 收盘) 两个 Series。"""
    hist = ak.fund_etf_hist_em(
        symbol=code, period="daily", start_date="19900101", end_date="20500101", adjust="qfq"
    )
    if hist is None or hist.empty:
        raise RuntimeError(f"东财无数据: {code}")
    hist = hist.sort_values("日期")
    dates = pd.to_datetime(hist["日期"]).reset_index(drop=True)
    close = pd.to_numeric(hist["收盘"], errors="coerce").astype(float).reset_index(drop=True)
    return dates, close


def hist_sina(code):
    """新浪：不复权价 + 累计分红，手算前复权（仅除息），返回 (日期, 收盘)。"""
    sym = ("sh" if code[0] == "5" else "sz") + code
    hist = ak.fund_etf_hist_sina(symbol=sym)
    if hist is None or hist.empty:
        raise RuntimeError(f"新浪无数据: {sym}")
    hist = hist.sort_values("date")
    close = hist["close"].to_numpy(dtype=float)

    div = ak.fund_etf_dividend_sina(symbol=sym).sort_values("日期")
    if div.empty:
        adj = close
    else:
        cum = div["累计分红"].to_numpy(dtype=float)
        div_days = div["日期"].to_numpy().astype("datetime64[D]")
        days = hist["date"].to_numpy().astype("datetime64[D]")
        # 每条历史行情在其日期时点已累计的分红
        idx = np.searchsorted(div_days, days, side="right") - 1
        upto = np.where(idx >= 0, cum[idx.clip(0)], 0.0)
        adj = close - (cum[-1] - upto)  # 前复权：减去该日之后的全部分红

    dates = pd.to_datetime(hist["date"]).reset_index(drop=True)
    return dates, pd.Series(adj)


def metrics(dates, close, price):
    """返回 (最新MA250, 当前比价在近5年比价中的分位%)。数据不足250天时分位为 None。"""
    s = pd.Series(np.asarray(close, dtype=float), index=pd.DatetimeIndex(dates))
    ma_series = s.rolling(N).mean()
    ma = float(ma_series.iloc[-1]) if pd.notna(ma_series.iloc[-1]) else float(s.mean())

    ratio_series = (s / ma_series).dropna()
    if ratio_series.empty:
        return ma, None

    cutoff = ratio_series.index[-1] - pd.DateOffset(years=YEARS)
    window = ratio_series[ratio_series.index >= cutoff]
    current = price / ma
    percentile = round(float((window.to_numpy() <= current).mean() * 100), 1)
    return ma, percentile


def compute(code):
    try:
        dates, close = hist_em(code)
        src = "em"
    except Exception:
        dates, close = hist_sina(code)
        src = "sina"  # 东财失败（限流/无数据）时回退
    quote = easyquotation.use("sina").stocks([code])[code]
    price = float(quote["now"])
    ma, percentile = metrics(dates, close, price)
    return {
        "code": code,
        "name": str(quote.get("name", "")).strip(),
        "ma250": round(ma, 3),
        "price": round(price, 3),
        "ratio": round(price / ma, 3),
        "percentile": percentile,
        "src": src,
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
