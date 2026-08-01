export const env = {
  API_URL:
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "http://127.0.0.1:8000",

  APP_ENV:
    process.env.NODE_ENV || "development",
};
