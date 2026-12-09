# Authentication flow

```mermaid
flowchart TD
    A[Open frontend] --> B{Existing HttpOnly session cookie?}
    B -- Yes --> C[GET /api/auth/me]
    B -- No --> D{Choose register or login}
    D -- Register --> E[Validate name, age, email, password]
    E --> F[Hash password with bcrypt]
    F --> G[Save user in MongoDB]
    G --> H[Sign JWT]
    D -- Login --> I[Find user by email]
    I --> J[Compare password with bcrypt]
    J -- Invalid --> K[Return generic login error]
    J -- Valid --> H
    H --> L[Set HttpOnly auth cookie]
    C --> M{Valid session?}
    L --> N[Load protected directory]
    M -- Yes --> N
    M -- No --> D
    N --> O{Role is faculty?}
    O -- No --> P[Read-only directory]
    O -- Yes --> Q[Allow directory create, update, delete]
    P --> R[Logout]
    Q --> R
    R --> S[Clear auth cookie]
```

## Project structure

```text
TASK/
├── Server.js
├── .env
├── .env.example
├── config/
│   └── cloudinary.js
├── middleware/
│   ├── authenticate.js
│   ├── checkRole.js
│   ├── logger.js
│   └── upload.js
├── models/
│   └── models.js
├── routes/
│   ├── authRoutes.js
│   └── userRoutes.js
├── docs/
│   └── auth-flow.md
└── pulseworks-frontend/
    ├── .env.example
    └── src/
        ├── App.jsx
        ├── App.css
        └── main.jsx
```

## Local configuration

Set `URL` to the MongoDB server and `MONGO_DB_NAME` to the database to use.
The provided local configuration selects the `test` database shown in MongoDB
Compass. Set `JWT_SECRET_KEY` to a private random secret in the backend `.env`.
Keep Cloudinary credentials set
for profile image uploads. `FACULTY_EMAILS` is a comma-separated allowlist:
only those addresses receive the faculty role during registration. All other
registrations receive the student role.

Start the backend from the project root with `npm start`, then start the
frontend from `pulseworks-frontend` with `npm run dev`. The frontend runs at
`http://localhost:5173/`; the backend and MongoDB use ports 5000 and 27017.

## Testing the protected users API in Postman

The `401 Please sign in to continue` response from `GET /api/users` is expected
when the request has no session cookie. Authenticate in Postman first:

1. Send `POST http://localhost:5000/api/auth/register` with a new email and
   this JSON body:

   ```json
   {
     "fullName": "Example Student",
     "age": 19,
     "email": "student@example.com",
     "password": "choose-a-password-123"
   }
   ```

   Registration responds with an `HttpOnly` `auth_token` cookie. Postman should
   retain it for `localhost`; confirm it in Postman's Cookies manager.
2. Send `GET http://localhost:5000/api/users` with no request body. Postman
   sends the saved cookie and the API returns the directory.

For an existing account, use `POST /api/auth/login` with its email and password
instead. Existing MongoDB records without a password hash cannot log in until
they have an account password. Do not send profile data in a GET request body;
use the registration route to create an account. Directory writes require a
faculty session.
