"""Mock BSE/NSE Reg 30 corporate-disclosure feed.

The real feeds live behind BSE/NSE's corporate-announcement portals, which
require anti-bot handling out of scope for this pass. This generator emits
realistic sample filings (including plenty of routine noise, matching the
real-world ~80% routine ratio) on the same interval a live poller would use,
so the rest of the pipeline (PDF/OCR routing, extraction, filtering) is
exercised end-to-end. Swap in a real scraper here later without touching
downstream code - the output shape stays identical.
"""

import random
from typing import Any

ACTIONABLE_TEMPLATES = [
    (
        "order_win",
        "{company} announces receipt of a Letter of Award worth Rs. {value} Cr from "
        "{client} for supply and installation of industrial equipment over 18 months.",
    ),
    (
        "contract_win",
        "{company} has been awarded a contract valued at Rs. {value} Cr by {client} "
        "under the government infrastructure modernization program.",
    ),
    (
        "fda_approval",
        "{company} announces receipt of USFDA approval for its manufacturing facility, "
        "enabling export of formulations valued at an estimated Rs. {value} Cr annually.",
    ),
    (
        "merger_acquisition",
        "{company} board approves acquisition of a {value} Cr stake in a complementary "
        "business to expand its regional footprint.",
    ),
    (
        "guidance_update",
        "{company} management provided updated guidance during its earnings call, "
        "citing improved order pipeline and margin outlook for the coming quarters.",
    ),
]

ROUTINE_TEMPLATES = [
    ("investor_meet", "{company} intimates the exchange regarding participation in an upcoming investor meet."),
    ("secretarial_compliance", "{company} submits secretarial compliance report for the quarter as per SEBI LODR."),
    ("voting_results", "{company} announces voting results of the postal ballot concluded on the scheduled date."),
    ("trading_window", "{company} intimates closure of trading window for designated persons ahead of results."),
    ("board_meeting_intimation", "{company} intimates the exchange of a board meeting scheduled to consider quarterly results."),
    ("shareholding_pattern", "{company} submits shareholding pattern for the quarter ended as per regulatory requirements."),
]

SAMPLE_CLIENTS = ["Indian Railways", "NHAI", "State Electricity Board", "Ministry of Defence", "a global Fortune 500 client"]


def generate_mock_disclosure(companies: list[dict[str, Any]]) -> dict[str, Any]:
    if not companies:
        companies = [{"ticker": "SAMPLE", "name": "Sample Industries Ltd"}]

    company = random.choice(companies)

    # ~80% routine, ~20% actionable - mirrors the real-world disclosure mix.
    if random.random() < 0.8:
        category, template = random.choice(ROUTINE_TEMPLATES)
        text = template.format(company=company["name"])
        title = f"{company['name']}: {category.replace('_', ' ').title()}"
    else:
        category, template = random.choice(ACTIONABLE_TEMPLATES)
        value = random.choice([120, 250, 480, 520, 750, 900, 1200])
        client = random.choice(SAMPLE_CLIENTS)
        text = template.format(company=company["name"], value=value, client=client)
        title = f"{company['name']}: {category.replace('_', ' ').title()} worth Rs. {value} Cr"

    return {
        "ticker": company["ticker"],
        "title": title,
        "raw_text": text,
        "category": category,
        "pdf_url": None,
        "is_scanned_pdf": False,
    }
