// Leave empty when the frontend and backend run together (npm start).
// For Vercel, put your deployed backend address here, for example:
// window.API_URL = 'https://slaughterhouse-api.vercel.app';
// Local run (npm start) uses the same address; the live site uses the deployed backend.
window.API_URL = ['localhost','127.0.0.1'].includes(location.hostname) ? '' : 'https://slaughterhouse-msbackend.vercel.app';
