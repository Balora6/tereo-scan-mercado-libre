# Tereo Scan Mercado Libre

Service for automated scanning and monitoring of products on the Mercado Libre marketplace. The service allows tracking listings by keywords and brands, analyzing prices, checking MAP (Minimum Advertised Price) compliance, and maintaining change history.

## 🚀 Features

- **Keyword Scanning**: Search for products by brands and keywords
- **MAP Compliance**: Check price compliance with minimum advertised price (MAP)
- **Duplicate Detection**: Detection and handling of duplicate listings
- **Change History**: Full change history tracking for listings and sellers
- **Currency Conversion**: Automatic price conversion between currencies

## 📋 Requirements

- Node.js (version 18 or higher)
- npm or yarn
- Account credentials:
  - Supabase (database)
  - Oxylabs (web scraping)
  - Currency API (currency conversion)

## 🔧 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd tereo-scan-mercado-libre
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the project root:
```env
# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Oxylabs
OXYLABS_USERNAME=your_oxylabs_username
OXYLABS_PASSWORD=your_oxylabs_password

# Currency API
CURRENCY_API_KEY=your_currency_api_key
```

## 🏃 Running

### Development Mode
```bash
npm run dev
```

The service will be available at `http://localhost:3000`

### Docker

Make sure you have a `.env` file with all required environment variables (see Installation section).

**Run with Docker Compose:**
```bash
docker compose up
```

This will build and start the service. The service will be available at `http://localhost:3000`

**Run in detached mode:**
```bash
docker compose up -d
```

**Stop the service:**
```bash
docker compose down
```

**View logs:**
```bash
docker compose logs -f
```

## 📡 API Endpoints

### POST `/scan-mercado-libre`

Starts scanning Mercado Libre with the specified parameters.

**Request Body:**
```json
{
  "brandId": "brand-uuid",
  "marketplaceId": "marketplace-uuid",
  "keywords": ["keyword 1", "keyword 2"],
  "brandNames": ["brand name 1", "brand name 2"]
}
```

**Response:**
```json
{
  "message": "Scan completed successfully"
}
```

**Headers:**
- `Authorization: Bearer <token>` - Supabase authorization token

## 🏗️ Project Structure

```
src/
├── database/              # Supabase connection
│   └── supabase-client.ts
├── providers/             # External service providers
│   ├── currency/         # Currency API provider
│   └── oxylabs/          # Oxylabs provider
├── scan_by_keywords_mercado_libre_listing/
│   ├── services/         # Scanning services
│   └── utils/            # Scanning utilities
├── services/             # Business logic
│   ├── authorized_storefronts/
│   ├── listing_history/  # Listing change history
│   ├── listings/         # Listing management
│   ├── marketplace/      # Marketplace management
│   ├── products/         # Product management
│   ├── scans/            # Scan management
│   └── sellers/          # Seller management
├── middlewares/          # Express middleware
├── utils/                # General utilities
└── index.ts              # Entry point
```

## 🔑 Key Components

### OxylabsProvider
Provider for web scraping via Oxylabs API. Supports:
- Automatic retries on rate limiting
- Product listing retrieval
- Detailed product information retrieval

### CurrencyProvider
Provider for currency conversion via Currency API. Includes:
- Currency rate caching (12 hours)
- Price conversion for MAP compliance

### Scanning
- Parallel page processing (5 concurrently)
- Parallel listing processing (10 concurrently)
- Automatic deduplication
- Scan status tracking

## 📝 Notes

- The service uses Supabase for data storage
- A valid Supabase JWT token is required for authorization
- Scanning is performed asynchronously in the background
- All operations are logged to the console
