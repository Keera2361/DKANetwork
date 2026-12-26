# DKANetwork

DKANetwork is a verified campus-network web application for Dr. Kalaignar Government Arts College, Kulithalai. It provides student and faculty registration, administrator ID verification, department notices, assignments, notifications, profiles, and encrypted chat.

## Technology

- Front end: React, Vite, React Bootstrap
- Back end: Node.js, Express, Socket.IO
- Database: MongoDB with Mongoose
- Storage: Cloudinary when configured, or local `server/uploads` during development

## Features

- Student and faculty signup with required institutional ID-card upload
- Department/programme selection for Undergraduate, Postgraduate, and Doctoral courses
- Admin approval workflow for submitted accounts
- Department notices and assignments
- Real-time notifications and direct or group encrypted chat
- Mobile bottom navigation, including Chat and Alerts
- Optional two-factor authentication

## Requirements

- Node.js 20 or later
- MongoDB running locally or a MongoDB Atlas connection string

## Setup

1. Install dependencies for both applications:

   ```bash
   cd server
   npm install

   cd ../client
   npm install
   ```

2. Create `server/.env` from `server/.env.example` and supply secure values:

   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/dkanetwork
   CLIENT_URL=http://localhost:5173
   JWT_SECRET=replace_with_a_long_random_value
   PASSWORD_PEPPER=replace_with_a_long_random_value
   MESSAGE_ENCRYPTION_KEY=replace_with_a_32_byte_aes256_key
   ```

   Cloudinary variables are optional. If omitted, uploaded ID cards and chat attachments are stored locally in `server/uploads`.

3. Start the API in one terminal:

   ```bash
   cd server
   npm run dev
   ```

4. Start the client in another terminal:

   ```bash
   cd client
   npm run dev
   ```

5. Open the URL displayed by Vite, normally `http://localhost:5173`.

## Admin account

Admin accounts cannot be created through the public signup form. To provision the first administrator:

1. Register a normal account in the app.
2. In MongoDB Compass, open the `dkanetwork` database and the `users` collection.
3. Update that account with:

   ```json
   {
     "role": "admin",
     "verificationStatus": "approved"
   }
   ```

4. Sign in again with the same email address and password. The Admin menu opens the verification dashboard.

## Production build

```bash
cd client
npm run build
```

The generated files are written to `client/dist`.

## Security notes

- Never commit `server/.env`, database credentials, JWT secrets, or Cloudinary keys.
- Change the example cryptographic values before deploying.
- Public signup only permits `student` and `faculty` roles; administrator roles are assigned separately.
