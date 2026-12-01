/**
 * Configuração do app Web do Firebase (projeto gustavo-arts).
 *
 * Onde pegar: Console do Firebase → ⚙ Configurações do projeto → Seus apps → app Web → "SDK setup and configuration" → Config.
 * Cole os valores abaixo. Esses dados NÃO são secretos (vão para o navegador de qualquer jeito) —
 * quem protege o banco são as regras em firestore.rules. Por isso podem ficar no repositório,
 * e o build do Codespace já sai ligado no Firebase, sem depender de .env.local.
 *
 * Se existir .env.local com NEXT_PUBLIC_FIREBASE_*, ele tem prioridade.
 * Enquanto apiKey estiver vazio, o site roda em MODO DEMONSTRAÇÃO (dados só no navegador).
 */
export const firebaseWebConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "gustavo-arts.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "gustavo-arts",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "gustavo-arts.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};
