# How to Run VedaKrishi AI

It looks like this is a Next.js (React) project, not a Python project! As such, it requires Node.js and a JavaScript package manager. 

Here are the step-by-step instructions to get it running:

## Prerequisites
- Ensure you have [Node.js](https://nodejs.org/) installed on your computer. 
- Ensure you have a package manager like `npm` (comes with Node.js) or `pnpm` installed.

## 1. Install Dependencies
This project contains a `pnpm-lock.yaml` file, which indicates `pnpm` is the preferred package manager, but `npm` will work as well.

Open your PowerShell or terminal in the project directory (`l:\PROJECTS\VedaKrishi_AI`) and run **one** of the following commands to install all the required packages:

**Using npm:**
```powershell
npm install
```

**Using pnpm (recommended):**
```powershell
pnpm install
```

## 2. Set Up Environment Variables
This project uses AI tools like Groq and OpenAI, which means you need to supply your API keys.
1. Make a copy of the `.env.example` file and name it `.env.local` (or `.env`).
2. Open `.env.local` in your editor and paste in your respective API keys.

## 3. Run the Development Server
Once dependencies are installed and your environment variables are set, start the server by running **one** of the following commands:

**Using npm:**
```powershell
npm run dev
```

**Using pnpm:**
```powershell
pnpm dev
```

## 4. Open the Application
Once the server starts successfully, open your web browser and go to:
**[http://localhost:3000](http://localhost:3000)**

*(Note: Since this is a Next.js app, you can freely delete the `venv` folder that we created earlier, as it's only used for Python projects.)*
