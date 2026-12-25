
# KrishiHaat – Backend Server

KrishiHaat is a farm-to-home harvest pre-order platform connecting agricultural operators with buyers. This repository contains the backend API and services for the platform.

## Features

- User authentication and role-based authorization.
- Crop information and management.
- Harvest batch creation and management.
- Buyer pre-orders and order management.
- SSLCommerz payment integration.
- Operator verification and administration.
- Image uploads using ImgBB.
- AI-powered harvest batch description generation using Google Gemini.

## Technology Stack

- Node.js
- Express.js
- MongoDB
- BetterAuth
- JSON Web Tokens (JWT)
- Google Gemini API (`@google/genai`)
- SSLCommerz
- ImgBB
- dotenv

## Installation and Setup

### 1. Clone the repository

```bash
git clone <YOUR_BACKEND_REPOSITORY_URL>
```

### 2. Navigate to the project

```bash
cd krishihaat-server
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root.

Configure the following variables using your own credentials and deployment settings:

```env
PORT=5000
CLIENT_URL=your_frontend_url
BETTER_AUTH_URL=your_auth_url

MONGODB_URI=your_mongodb_connection_string
DB_NAME=krishihaat

SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password
SSLCOMMERZ_IS_LIVE=false

BACKEND_URL=your_backend_url
IMGBB_API_KEY=your_imgbb_api_key

GEMINI_API_KEY=your_google_gemini_api_key
```

**Security:** Never commit your `.env` file or expose API keys, database credentials, authentication secrets, or payment credentials.

### 5. Run the development server

```bash
npm run dev
```

For production:

```bash
npm start
```

The local backend server runs at:

`http://localhost:5000`

## API Routes

| Module | Base Endpoint | Purpose |
|---|---|---|
| Crops | `/api/crops` | Crop information and management |
| Test | `/api/test` | Backend testing |
| Role Test | `/api/role-test` | Role-based access testing |
| Operators | `/api/operators` | Operator-related operations |
| Batches | `/api/batches` | Harvest batch management |
| Orders | `/api/orders` | Buyer order management |
| Payments | `/api/payments` | Payment processing |
| Admin | `/api/admin` | Administrative operations |
| Uploads | `/api/uploads` | Image upload operations |
| AI | `/api/ai` | AI-powered description generation |

## AI Batch Description Writer

KrishiHaat integrates Google's Gemini API to help verified operators generate professional harvest batch descriptions.

### How it works

1. The operator selects an active crop from the database.
2. The operator provides harvest quality details and optional keywords.
3. The backend retrieves the selected crop's information from MongoDB.
4. Gemini generates a concise description using the supplied information.
5. The generated description is placed in the batch form, where the operator can edit it before submission.

### AI Endpoint

**Method:** `POST`

**Endpoint:** `/api/ai/generate-description`

**Access:** Authenticated and verified operators only.

**Request body:**

```json
{
  "cropId": "MONGODB_CROP_OBJECT_ID",
  "district": "Rajshahi",
  "quality": "Fresh, naturally ripened mangoes",
  "keywords": "Sweet, juicy, seasonal harvest"
}
```

**Successful response:**

```json
{
  "success": true,
  "message": "Harvest description generated successfully!",
  "data": {
    "description": "Generated harvest description..."
  }
}
```

The AI feature uses crop information stored in MongoDB and generates descriptions of approximately 50–80 words.

The Gemini API key is stored exclusively in the backend environment. It is never exposed to the frontend.

## Database

KrishiHaat uses MongoDB with the database name `krishihaat`.

Main application collections:

- `users`
- `crops`
- `batches`
- `orders`
- `payments`

BetterAuth may also maintain additional authentication-related collections.

## Authentication and Security

- BetterAuth handles authentication.
- JWT verification protects private API routes.
- Role-based middleware restricts protected operations.
- Only verified operators can perform restricted operator operations, including AI description generation.
- Backend validation checks incoming AI request data.
- Sensitive credentials are managed through environment variables.

## License

This project was developed as an academic full-stack web development assignment.
