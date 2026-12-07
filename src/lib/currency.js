import { useSelector, useDispatch } from "react-redux";
import { BASE_CURRENCIES, setCurrency } from "./features/currencySlice";

export function formatCurrencyAmount(
  usdAmount,
  currencyCode = "USD",
  ratesMap = BASE_CURRENCIES
) {
  const numeric = Number(usdAmount) || 0;
  const cfg =
    ratesMap?.[currencyCode] ||
    ratesMap?.USD ||
    BASE_CURRENCIES.USD;
  const converted = numeric * (Number(cfg.rate) || 1);

  if (cfg.code === "LKR" || cfg.code === "JPY" || cfg.code === "INR") {
    return `${cfg.symbol}${Math.round(converted).toLocaleString()}`;
  }
  const hasDecimals = Math.abs(converted % 1) > 0.01;
  return `${cfg.symbol}${converted.toLocaleString(undefined, {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function useCurrency() {
  const dispatch = useDispatch();
  const rates = useSelector((state) => state.currency?.rates || BASE_CURRENCIES);
  const code = useSelector((state) => state.currency?.code || "USD");

  const info = rates[code] || rates.USD || BASE_CURRENCIES.USD;

  return {
    code: info.code,
    symbol: info.symbol,
    rate: info.rate,
    currencies: Object.values(rates),
    changeCurrency: (nextCode) => dispatch(setCurrency(nextCode)),
    formatPrice: (usdAmount) => formatCurrencyAmount(usdAmount, info.code, rates),
  };
}
