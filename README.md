YouTube Tutorial on how I built this portfolio => https://youtu.be/ESHaail1eGc

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Cloudinary project images

Project images use a signed upload flow. The React app sends the current Firebase ID token to the Express API. The API verifies the token, checks it belongs to the configured admin account, and returns a short-lived Cloudinary upload signature for the fixed `portfolio` folder. The browser then uploads the image directly to Cloudinary; the API secret stays on the server.

### Run both apps locally

1. Copy `server/.env.example` to `server/.env`. Fill in the Firebase service-account `client_email` and `private_key`, and the Cloudinary cloud name, API key, and API secret. Keep this file private; it is ignored by Git.
2. In the `server` folder, run `npm install` and `npm start`. The API listens on `127.0.0.1:5000` and allows the React origin in `CLIENT_ORIGIN`.
3. In the project root, copy `.env.example` to `.env.local`. Fill in the Firebase **web app** config values from Firebase Console > Project settings > General > Your apps, then set `REACT_APP_API_URL=http://localhost:5000`. These web config values initialize Firebase Auth in React; they are separate from the server service-account key. Run `npm start` in a second terminal.

Run the API access checks from the `server` folder with `npm test`. They verify missing-token, non-admin, unverified-account, and authorized-admin cases using mocked Firebase token verification.

### Deploy the API

Use Node.js 22 or newer on the VPS. Copy the `server` folder to the VPS, install its dependencies, and provide the same server environment values there. Set `CLIENT_ORIGIN` to the deployed React site's origin, run the API behind an HTTPS reverse proxy, and keep `HOST=127.0.0.1` when the proxy runs on the same VPS. Build the React app with `REACT_APP_API_URL` set to the API's HTTPS URL. Never place Firebase service-account credentials or `CLOUDINARY_API_SECRET` in a `REACT_APP_*` variable.

### Contact form email delivery

The contact form uses EmailJS. Add `REACT_APP_EMAILJS_SERVICE_ID`, `REACT_APP_EMAILJS_TEMPLATE_ID`, and `REACT_APP_EMAILJS_PUBLIC_KEY` to the root `.env.local`. In the EmailJS template, set **To Email** to the inbox that should receive messages, map the `name`, `email`, `subject`, and `message` fields, and set **Reply-To** to `{{email}}`. The current contact page displays `charlesmugambi100@gmail.com` as its email address. The template's recipient is configured in EmailJS; it is not accepted from the visitor's form. Restart React after changing environment values. The public key is intended for browser use; do not put an EmailJS private key, Firebase service-account key, or Cloudinary secret in React.

### Single-container Docker and Render deployment

The root `Dockerfile` builds React and runs Express in one container. Express serves the generated `build` directory, keeps `/api/*` routes on the API, supports React client-side routes, and exposes `/health` for Render health checks. Production React requests use the same-origin `/api` path. Firestore stores projects and skills; Cloudinary stores project images, so the app does not depend on container-local persistent files.

For a local Docker run, provide the public React Firebase configuration and EmailJS identifiers as Docker build arguments, then provide the server credentials only at container runtime:

```powershell
docker build -t charles-portfolio `
  --build-arg REACT_APP_FIREBASE_API_KEY=your-web-api-key `
  --build-arg REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com `
  --build-arg REACT_APP_FIREBASE_PROJECT_ID=micheni-portfolio-v1 `
  --build-arg REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your-sender-id `
  --build-arg REACT_APP_FIREBASE_APP_ID=your-web-app-id `
  --build-arg REACT_APP_FIREBASE_MEASUREMENT_ID=your-measurement-id `
  --build-arg REACT_APP_EMAILJS_SERVICE_ID=your-service-id `
  --build-arg REACT_APP_EMAILJS_TEMPLATE_ID=your-template-id `
  --build-arg REACT_APP_EMAILJS_PUBLIC_KEY=your-public-key .

docker run --rm -p 5000:5000 --env-file server/.env -e HOST=0.0.0.0 -e PORT=5000 charles-portfolio
```

The build arguments above are public web configuration values only. Never pass `FIREBASE_PRIVATE_KEY` or `CLOUDINARY_API_SECRET` as build arguments. `.dockerignore` excludes `.env` files, service-account JSON files, dependency directories, and existing build output from the Docker context.

The root `render.yaml` defines one free Docker web service and a `/health` check. To deploy it, connect this Git repository in Render and create the Blueprint. Render prompts for values marked `sync: false`; enter the React Firebase web config, EmailJS public settings, Firebase Admin credentials, and Cloudinary settings in the Render environment. The Admin private key and Cloudinary API secret are used only when Express starts. Render injects `PORT`; the service binds to `0.0.0.0` and that port. The Dockerfile uses only public React configuration during the build, never the server secrets.

After the first deploy, add the assigned `*.onrender.com` hostname (without `https://`) to Firebase Console > Authentication > Settings > Authorized domains. Production uses same-origin requests, so a separate `CLIENT_ORIGIN` value is not needed. Local development continues to use `CLIENT_ORIGIN=http://localhost:3000` for the two-server setup.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
