# -*- coding: utf-8 -*-
"""场内 ETF：实时价 / 250日前复权均线 比例。

用法: python etf_ma_ratio.py 510300
输出: {"code": "510300", "ma250": 4.615, "price": 4.08, "ratio": 0.884}
"""
import json
import sys

import akshare as ak
import easyquotation
import numpy as np

N = 250


def ma250_em(code):
    """东方财富：直接返回前复权价（含分红、拆分）。"""
    hist = ak.fund_etf_hist_em(
        symbol=code, period="daily", start_date="19900101", end_date="20500101", adjust="qfq"
    )
    if hist is None or hist.empty:
        raise RuntimeError(f"东财无数据: {code}")
    return float(hist["收盘"].tail(N).mean())


def ma250_sina(code):
    """新浪：不复权价 + 累计分红，手算前复权（仅除息）。"""
    sym = ("sh" if code[0] == "5" else "sz") + code
    hist = ak.fund_etf_hist_sina(symbol=sym).sort_values("date")
    if hist is None or hist.empty:
        raise RuntimeError(f"新浪无数据: {sym}")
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

    return float(adj[-N:].mean())


def compute(code):
    try:
        ma, src = ma250_em(code), "em"
    except Exception:
        ma, src = ma250_sina(code), "sina"  # 东财失败（限流/无数据）时回退
    quote = easyquotation.use("sina").stocks([code])[code]
    price = float(quote["now"])
    return {
        "code": code,
        "name": str(quote.get("name", "")).strip(),
        "ma250": round(ma, 3),
        "price": round(price, 3),
        "ratio": round(price / ma, 3),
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
