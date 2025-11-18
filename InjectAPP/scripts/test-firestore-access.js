// Script para testar acesso ao Firestore com usuário admin
// Execute: node scripts/test-firestore-access.js

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, getDoc, query, where, limit } from 'firebase/firestore';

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

async function testFirestoreAccess() {
  try {
    console.log('🔐 Fazendo login como admin...\n');

    // Login
    const userCredential = await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    const userId = userCredential.user.uid;

    console.log('✅ Login realizado com sucesso');
    console.log('📋 UID:', userId);
    console.log('');

    // Teste 1: Ler documento do próprio usuário
    console.log('📝 TESTE 1: Ler documento do usuário');
    try {
      const userDocRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        console.log('✅ Sucesso - Documento do usuário lido');
        console.log('   Dados:', JSON.stringify(userDoc.data(), null, 2));
      } else {
        console.log('❌ Falha - Documento não existe');
      }
    } catch (error) {
      console.log('❌ ERRO:', error.code || error.message);
    }
    console.log('');

    // Teste 2: Listar pacientes
    console.log('📝 TESTE 2: Listar pacientes');
    try {
      const pacientesRef = collection(db, 'pacientes');
      const q = query(pacientesRef, limit(5));
      const snapshot = await getDocs(q);

      console.log('✅ Sucesso - Pacientes listados');
      console.log(`   Total encontrado: ${snapshot.docs.length}`);

      if (snapshot.docs.length > 0) {
        console.log('   Primeiro paciente:', snapshot.docs[0].data().nome);
      }
    } catch (error) {
      console.log('❌ ERRO:', error.code || error.message);
      console.log('   Detalhes:', error);
    }
    console.log('');

    // Teste 3: Listar medicamentos
    console.log('📝 TESTE 3: Listar medicamentos');
    try {
      const medicamentosRef = collection(db, 'medicamentos');
      const q = query(medicamentosRef, limit(5));
      const snapshot = await getDocs(q);

      console.log('✅ Sucesso - Medicamentos listados');
      console.log(`   Total encontrado: ${snapshot.docs.length}`);
    } catch (error) {
      console.log('❌ ERRO:', error.code || error.message);
    }
    console.log('');

    // Teste 4: Listar lotes
    console.log('📝 TESTE 4: Listar lotes');
    try {
      const lotesRef = collection(db, 'lotes');
      const q = query(lotesRef, limit(5));
      const snapshot = await getDocs(q);

      console.log('✅ Sucesso - Lotes listados');
      console.log(`   Total encontrado: ${snapshot.docs.length}`);
    } catch (error) {
      console.log('❌ ERRO:', error.code || error.message);
    }
    console.log('');

    // Teste 5: Verificar todos os usuários (permissão admin)
    console.log('📝 TESTE 5: Listar todos os usuários (admin only)');
    try {
      const usersRef = collection(db, 'users');
      const snapshot = await getDocs(usersRef);

      console.log('✅ Sucesso - Usuários listados');
      console.log(`   Total encontrado: ${snapshot.docs.length}`);
    } catch (error) {
      console.log('❌ ERRO:', error.code || error.message);
    }
    console.log('');

    console.log('╔════════════════════════════════════════════╗');
    console.log('║     TESTES CONCLUÍDOS                      ║');
    console.log('╚════════════════════════════════════════════╝');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro fatal:', error.message);
    console.error('Código:', error.code);
    process.exit(1);
  }
}

testFirestoreAccess();
