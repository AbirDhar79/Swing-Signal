from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central config. Every external-provider knob defaults to the mock
    implementation so the whole pipeline runs with zero paid API keys.
    Flip *_PROVIDER to a real provider name once a key is available - no
    code changes required, see app/llm/factory.py.
    """

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    postgres_dsn: str = "postgresql://postgres:postgres@localhost:5432/stockmarket"
    redis_url: str = "redis://localhost:6379/0"

    tier2_extraction_provider: str = "mock"  # mock | deepseek | qwen
    tier2_api_key: str = ""
    ocr_provider: str = "mock"  # mock | qwen-vl | llamaparse
    ocr_api_key: str = ""

    # Free FA/TA. Keep Zerodha as the paid live-data slot in the Node backend.
    market_data_provider: str = "yfinance"  # yfinance | mock

    news_poll_interval_minutes: int = 3
    bse_nse_poll_interval_minutes: int = 2
    news_keywords: str = (
        "NSE order win,BSE regulatory disclosure,India stock market order,NSE contract win"
    )

    port: int = 8000

    @property
    def news_keyword_list(self) -> list[str]:
        return [k.strip() for k in self.news_keywords.split(",") if k.strip()]


settings = Settings()
