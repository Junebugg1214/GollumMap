# Authentication Setup

This application uses NextAuth.js v5 with passwordless email-only authentication (magic links).

## Features

- **Passwordless authentication** - Users sign in via email magic links
- **Email-only** - No OAuth providers, no passwords
- **Rate limiting** - Prevents abuse of magic link requests (per email and per IP)
- **Session persistence** - JWT-based sessions
- **Protected routes** - `/map`, `/evidence`, `/methods`, and `/api/*` routes require authentication

## Environment Variables

Create a `.env.local` file in the `ui/` directory with the following:

```bash
# Database
DATABASE_URL="file:./dev.db"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# Email Configuration
# Option 1: Using Resend (recommended)
RESEND_API_KEY="re_xxxxxxxxxxxxx"
EMAIL_FROM="noreply@yourdomain.com"

# Option 2: Using SMTP
# EMAIL_SERVER="smtp://username:password@smtp.example.com:587"
# EMAIL_FROM="noreply@example.com"
```

### Generating NEXTAUTH_SECRET

```bash
openssl rand -base64 32
```

## Email Providers

### Resend (Recommended)

1. Sign up at [resend.com](https://resend.com)
2. Get your API key
3. Verify your domain
4. Set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`

### SMTP

Configure any SMTP server:

```bash
EMAIL_SERVER="smtp://username:password@smtp.example.com:587"
EMAIL_FROM="noreply@example.com"
```

### Development Testing

For development, you can use:
- **Mailtrap** - `smtp://user:pass@smtp.mailtrap.io:2525`
- **Ethereal Email** - Generates test credentials automatically

## Database Setup

The authentication system uses Prisma with the following models:
- `User` - User accounts
- `Account` - OAuth accounts (not used, but required by NextAuth)
- `Session` - Active sessions
- `VerificationToken` - Magic link tokens

Run migrations:

```bash
pnpm db:migrate
```

## Rate Limiting

Rate limiting is implemented to prevent abuse:

- **Per email**: 3 requests per 15 minutes
- **Per IP**: 10 requests per 15 minutes

Rate limits are enforced before sending magic links. Users who exceed limits will see an error message with a retry time.

## Routes

### Public Routes
- `/login` - Sign in page
- `/api/auth/*` - NextAuth API routes

### Protected Routes
- `/map` - Genomic map visualization
- `/evidence` - Evidence browser
- `/methods` - Methodology documentation
- `/api/*` (except `/api/auth/*`) - API endpoints

Unauthenticated users accessing protected routes are redirected to `/login` with a `callbackUrl` parameter.

## Usage

### Sign In Flow

1. User visits `/login`
2. Enters email address
3. Clicks "Send sign-in link"
4. Rate limiting is checked
5. If allowed, magic link is sent via email
6. User clicks link in email
7. User is signed in and redirected to `/map`

### Sign Out

Users can sign out using the "Sign out" button in the header. This clears the session and redirects to `/login`.

## Session Management

Sessions are managed using JWT tokens stored in HTTP-only cookies. Sessions persist across browser restarts until:
- User explicitly signs out
- Token expires (default: 30 days)
- Server restarts (in development)

## Security Notes

- Magic links expire after 24 hours
- Rate limiting prevents brute force attacks
- Sessions use secure HTTP-only cookies
- No passwords are stored
- Email addresses are validated before sending links

