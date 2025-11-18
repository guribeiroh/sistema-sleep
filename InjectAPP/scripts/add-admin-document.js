// Script para adicionar documento do admin no Firestore
// Execute: node scripts/add-admin-document.js

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, Timestamp } from 'firebase/firestore';

// Configuração do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyA4nxMlueHNBJHZ52_PK2-BU63lQoMY4nk",
  authDomain: "injectapp-cd5ee.firebaseapp.com",
  projectId: "injectapp-cd5ee",
  storageBucket: "injectapp-cd5ee.firebasestorage.app",
  messagingSenderId: "146131402344",
  appId: "1:146131402344:web:c7833e5b390d69f4b3c5dd"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Dados do admin
const adminEmail = "admin@injectapp.com";
const adminPassword = "Admin@123456";

async function addAdminDocument() {
  try {
    console.log('🔐 Fazendo login com o admin...');

    // Fazer login com o admin
    const userCredential = await signInWithEmailAndPassword(
      auth,
      adminEmail,
      adminPassword
    );

    const userId = userCredential.user.uid;
    console.log('✅ Login realizado. UID:', userId);

    // Criar/atualizar documento do usuário no Firestore
    await setDoc(doc(db, 'users', userId), {
      email: adminEmail,
      nome: "Administrador",
      sobrenome: "Sistema",
      cpf: "00000000000",
      telefone: "(00) 00000-0000",
      role: "admin",
      ativo: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    console.log('✅ Documento do admin criado no Firestore!');
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║     ✅ ADMIN CONFIGURADO COM SUCESSO!      ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('\n📧 Email:', adminEmail);
    console.log('🔑 Senha:', adminPassword);
    console.log('👤 Role: admin');
    console.log('\n⚠️  IMPORTANTE: Altere a senha no primeiro login!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  }
}

addAdminDocument();
