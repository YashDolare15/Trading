from datetime import datetime, timezone

async def get_news(symbol):
    # Replace with a licensed news/search provider. Never scrape sites in violation of their terms.
    # Sample entries are explicitly labelled so they cannot be mistaken for current headlines.
    return [
        {"source":"DEMO","title":"Sample market headline — connect a news provider for live coverage",
         "summary":f"News intelligence for {symbol} is currently in demonstration mode.",
         "publishedAt":datetime.now(timezone.utc).isoformat(),"sentiment":"Neutral","demo":True},
        {"source":"SYSTEM","title":"Monitor scheduled economic releases",
         "summary":"Connect an economic-calendar provider to receive verified event times and impact labels.",
         "publishedAt":datetime.now(timezone.utc).isoformat(),"sentiment":"Neutral","demo":True}
    ]
