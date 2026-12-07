import { createSlice } from "@reduxjs/toolkit";

// Default currencies available immediately on first paint (hydrated/overridden from DB /api/site-content)
export const BASE_CURRENCIES = {
  USD: { code: "USD", symbol: "$", rate: 1, label: "USD ($)" },
  LKR: { code: "LKR", symbol: "Rs. ", rate: 300, label: "LKR (Rs.)" },
  EUR: { code: "EUR", symbol: "€", rate: 0.92, label: "EUR (€)" },
  GBP: { code: "GBP", symbol: "£", rate: 0.79, label: "GBP (£)" },
  AUD: { code: "AUD", symbol: "A$", rate: 1.54, label: "AUD (A$)" },
  JPY: { code: "JPY", symbol: "¥", rate: 155, label: "JPY (¥)" },
  INR: { code: "INR", symbol: "₹", rate: 84, label: "INR (₹)" },
  SGD: { code: "SGD", symbol: "S$", rate: 1.34, label: "SGD (S$)" },
  AED: { code: "AED", symbol: "AED ", rate: 3.67, label: "AED (د.إ)" },
};

const savedCurrency =
  typeof window !== "undefined"
    ? window.localStorage.getItem("staylux_currency")
    : null;

const initialState = {
  code: savedCurrency || "USD",
  rates: BASE_CURRENCIES,
};

export const currencySlice = createSlice({
  name: "currency",
  initialState,
  reducers: {
    setCurrency: (state, action) => {
      const next = String(action.payload || "").toUpperCase();
      if (state.rates[next] || next === "USD") {
        state.code = next;
        if (typeof window !== "undefined") {
          window.localStorage.setItem("staylux_currency", next);
        }
      }
    },
    setExchangeRates: (state, action) => {
      const list = Array.isArray(action.payload) ? action.payload : [];
      if (list.length === 0) return;
      const nextMap = {};
      for (const item of list) {
        if (!item?.code || !Number(item.rate)) continue;
        const code = String(item.code).toUpperCase();
        nextMap[code] = {
          code,
          symbol: item.symbol || "$",
          rate: Number(item.rate),
          label: item.label || code,
        };
      }
      if (Object.keys(nextMap).length > 0) {
        state.rates = nextMap;
        if (!nextMap[state.code]) {
          state.code = nextMap.USD ? "USD" : Object.keys(nextMap)[0];
        }
      }
    },
  },
});

export const { setCurrency, setExchangeRates } = currencySlice.actions;
export default currencySlice.reducer;
