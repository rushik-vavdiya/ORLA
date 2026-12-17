import { OAuth2Client } from "google-auth-library";
import { env } from "./env.js";

/**
 * Google OAuth client used to verify ID tokens from Google login.
 */
const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export default googleClient;
