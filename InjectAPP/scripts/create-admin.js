// Script para criar o primeiro usuário admin
// Execute: node scripts/create-admin.js

import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, Timestamp } from 'firebase/firestore';

// Configuração do Firebase (usando as mesmas variáveis do projeto)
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
const adminData = {
  email: "admin@injectapp.com",
  password: "Admin@123456",
  nome: "Administrador",
  sobrenome: "Sistema",
  cpf: "00000000000",
  telefone: "(00) 00000-0000",
  role: "admin"
};

async function createAdmin() {
  try {
    console.log('🚀 Criando usuário admin...');

    // 1. Criar usuário no Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      adminData.email,
      adminData.password
    );

    const userId = userCredential.user.uid;
    console.log('✅ Usuário criado no Authentication:', userId);

    // 2. Criar documento do usuário no Firestore
    await setDoc(doc(db, 'users', userId), {
      email: adminData.email,
      nome: adminData.nome,
      sobrenome: adminData.sobrenome,
      cpf: adminData.cpf,
      telefone: adminData.telefone,
      role: adminData.role,
      ativo: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });

    console.log('✅ Dados do usuário salvos no Firestore');
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║     ✅ ADMIN CRIADO COM SUCESSO!           ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('\n📧 Email:', adminData.email);
    console.log('🔑 Senha:', adminData.password);
    console.log('👤 Role: admin');
    console.log('\n⚠️  IMPORTANTE: Altere a senha no primeiro login!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao criar admin:', error.message);

    if (error.code === 'auth/email-already-in-use') {
      console.log('\n💡 O usuário admin já existe. Use as credenciais:');
      console.log('📧 Email:', adminData.email);
      console.log('🔑 Senha:', adminData.password);
    }

    process.exit(1);
  }
}

createAdmin();
