# CrawlHub MCP Server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-3bet-crawl-crawlhub-mcp-8c6f6f0c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-3bet-crawl-crawlhub-mcp-8c6f6f0c)

Official Model Context Protocol (MCP) server for [CrawlHub](https://crawlhub.ai).

Connect Claude Code, Cursor, VS Code, Windsurf, Claude Desktop, or any MCP client to **`https://crawlhub.ai/mcp`** to run every customer action available in the CrawlHub dashboard and free web tools.

## Hosted Endpoint

- **URL:** `https://crawlhub.ai/mcp`
- **Transport:** Streamable HTTP (JSON-RPC 2.0)
- **Authentication:** Optional for public tools. For account, wallet, residential, datacenter, and ISP tools, pass `Authorization: Bearer ch_mcp_...`
- **API Keys:** Create and revoke Personal Access Tokens at [crawlhub.ai/dashboard/#keys](https://crawlhub.ai/dashboard/#keys)

## Quick Setup

### Claude Code

```bash
claude mcp add --transport http crawlhub https://crawlhub.ai/mcp \
  --header "Authorization: Bearer YOUR_CRAWLHUB_MCP_KEY"
```

To try public tools without an account:

```bash
claude mcp add --transport http crawlhub https://crawlhub.ai/mcp
```

### Cursor / Windsurf

Add to `.cursor/mcp.json` or `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "crawlhub": {
      "url": "https://crawlhub.ai/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_CRAWLHUB_MCP_KEY"
      }
    }
  }
}
```

### VS Code (Copilot MCP)

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "crawlhub": {
      "type": "http",
      "url": "https://crawlhub.ai/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_CRAWLHUB_MCP_KEY"
      }
    }
  }
}
```

### Claude Desktop (local stdio bridge)

Claude Desktop uses stdio for local configs. This repository ships a zero-dependency Node.js 18+ stdio bridge:

```json
{
  "mcpServers": {
    "crawlhub": {
      "command": "npx",
      "args": ["-y", "github:3bet-crawl/crawlhub-mcp"],
      "env": {
        "CRAWLHUB_API_KEY": "YOUR_CRAWLHUB_MCP_KEY"
      }
    }
  }
}
```

You can also omit `CRAWLHUB_API_KEY` to use public tools only, or pass `CRAWLHUB_EMAIL` and `CRAWLHUB_PASSWORD` to authenticate directly against Supabase Auth with automatic token refresh.

## Tools (49)

### Public and Free Tools (no authentication required)
- `get_pricing_catalog`: Live USD wallet packs, per-tier rates across all products, and real-time stock by country
- `check_proxy`: Test HTTP, HTTPS, or SOCKS5 proxy connectivity, exit IP, country, latency, and optional HTTPS target
- `diagnose_proxy_session`: Run 2 to 5 sequential checks to detect sticky vs rotating proxy behavior
- `check_robots_txt`: Fetch `robots.txt` and evaluate crawl rules plus an AI crawler access matrix (Googlebot, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot, Bytespider, Applebot-Extended)
- `convert_proxy_format`: Convert up to 500 proxy lines between URL, `host:port:user:pass`, `user:pass@host:port`, `host:port`, CSV, and JSON
- `calculate_proxy_bandwidth`: Estimate monthly GB and CrawlHub tier costs from request volume and page size
- `generate_curl_proxy`: Build shell-safe cURL, Python `httpx`, and Node.js `undici` proxy snippets
- `generate_user_agents`: Generate modern browser User-Agent strings with matching Client Hints headers
- `submit_stock_request`: Request out-of-stock products or multi-country IP splits
- `send_support_message`: Send a support question or sales inquiry to `hello@crawlhub.ai`

### Account, Settings, Drafts, Notifications, and Keys
- `account_signup`, `account_resend_verification`, `account_request_password_reset`
- `account_get_profile`, `account_update_profile`, `account_set_timezone`
- `account_save_draft`, `account_clear_draft`
- `account_list_notifications`, `account_mark_notifications_read`
- `account_change_email` (requires session JWT + `confirm: true`)
- `account_sign_out_everywhere` (`confirm: true`)
- `account_delete` (requires exact email, current password, and `confirm: true`)
- `mcp_tokens_list`, `mcp_token_create` (session JWT only), `mcp_token_revoke` (`confirm: true`)

### Residential Proxies
- `residential_get_status`: Granted, consumed, and remaining GB, gateway health, login, and 30-day usage breakdown
- `residential_get_credentials`: Saved Vault password, targeted proxy URLs (`__cc_`, `__city_`, `__sid_`, `__min_`), and code snippets
- `residential_issue_password`: Generate initial password or rotate existing password (`rotate: true` requires `confirm: true`)
- `residential_save_legacy_password`: Save an existing hash-verified legacy password to Vault
- `residential_test_connection`: Live test of your own CrawlHub residential proxy without exposing credentials in tool arguments

### Wallet, Billing, Auto Top-up, Refunds, and Datacenter Rentals
- `wallet_get_summary`: Balance USD, active tier, rates, top-up lots with 14-day refund eligibility, ledger, auto top-up config, datacenter rentals
- `wallet_create_topup_checkout`: Hosted Stripe Checkout link for one-time USD top-ups ($29 to $2,000)
- `wallet_create_card_setup_checkout`: Hosted Stripe Setup Checkout link to save or replace a backup card
- `wallet_configure_auto_topup`: Configure automatic top-up (`confirm: true` required when enabling)
- `wallet_request_refund`: Submit a 14-day refund request (`confirm: true`)
- `datacenter_rental_start`, `datacenter_rental_change_quantity`, `datacenter_rental_cancel`, `datacenter_rental_resume` (`confirm: true`)

### Static ISP Proxies
- `isp_list_packages`: Approved ISP locations, live stock, min IPs (10), 30-day unit price, and wallet balance
- `isp_list_subscriptions`: Active subscriptions, renewal consent wording, saved card, credentials, and ready proxy lists
- `isp_purchase`: Buy static ISP proxies from wallet balance (`consent_accepted: true` and `confirm: true`)
- `isp_toggle_auto_renew`, `isp_update_whitelist`, `isp_switch_auth_type`, `isp_regenerate_password`, `isp_swap_ips` (`confirm: true`)
- `isp_sync_credentials`: Refresh proxy credentials and list from the ISP network

## Resources and Prompts

- **Resources:** `crawlhub://pricing/catalog`, `crawlhub://docs/proxy-formats`, `crawlhub://docs/mcp-auth`, `crawlhub://account/summary`
- **Prompts:** `setup-residential-proxy`, `buy-and-configure-isp-proxies`, `check-account-and-usage`, `audit-target-before-scraping`

## Security

- Personal Access Tokens (`ch_mcp_...`) are stored as SHA-256 hashes only and can be revoked at any time.
- PATs are strictly customer-scoped: they cannot access staff/admin routes, mint new PATs, or change account email.
- All money-moving and destructive tools carry MCP `destructiveHint: true` and require `confirm: true`.

## License

MIT
