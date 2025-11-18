// Script para verificar e corrigir o documento do admin no Firestore
// Execute: node scripts/verify-admin.js

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';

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

async function verifyAndFixAdmin() {
  try {
    console.log('🔍 Verificando usuário admin...\n');

    // 1. Fazer login com o admin
    console.log('🔐 Fazendo login...');
    const userCredential = await signInWithEmailAndPassword(
      auth,
      adminEmail,
      adminPassword
    );

    const userId = userCredential.user.uid;
    console.log('✅ Login realizado com sucesso');
    console.log('📋 UID:', userId);
    console.log('📧 Email:', userCredential.user.email);
    console.log('');

    // 2. Verificar se o documento existe no Firestore
    console.log('🔍 Verificando documento no Firestore...');
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();
      console.log('✅ Documento encontrado no Firestore!');
      console.log('');
      console.log('📊 Dados do usuário:');
      console.log('   Nome:', userData.nome, userData.sobrenome);
      console.log('   Email:', userData.email);
      console.log('   Role:', userData.role);
      console.log('   Ativo:', userData.ativo);
      console.log('   CPF:', userData.cpf);
      console.log('   Telefone:', userData.telefone);
      console.log('');

      // Verificar se todos os campos necessários estão presentes
      const requiredFields = ['email', 'nome', 'sobrenome', 'cpf', 'telefone', 'role', 'ativo'];
      const missingFields = requiredFields.filter(field => !(field in userData));

      if (missingFields.length > 0) {
        console.log('⚠️  Campos faltando:', missingFields.join(', '));
        console.log('🔧 Atualizando documento...');

        await setDoc(userDocRef, {
          email: adminEmail,
          nome: userData.nome || "Administrador",
          sobrenome: userData.sobrenome || "Sistema",
          cpf: userData.cpf || "00000000000",
          telefone: userData.telefone || "(00) 00000-0000",
          role: userData.role || "admin",
          ativo: userData.ativo !== false,
          createdAt: userData.createdAt || Timestamp.now(),
          updatedAt: Timestamp.now()
        }, { merge: true });

        console.log('✅ Documento atualizado com sucesso!');
      } else {
        console.log('✅ Todos os campos necessários estão presentes!');
      }
    } else {
      console.log('❌ Documento NÃO encontrado no Firestore!');
      console.log('🔧 Criando documento...');

      // Criar documento do usuário no Firestore
      await setDoc(userDocRef, {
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

      console.log('✅ Documento criado com sucesso!');
    }

    console.log('');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║     ✅ VERIFICAÇÃO CONCLUÍDA!              ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('');
    console.log('🎉 Agora você pode fazer login com:');
    console.log('   📧 Email:', adminEmail);
    console.log('   🔑 Senha:', adminPassword);
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error('');

    if (error.code === 'auth/user-not-found') {
      console.log('💡 O usuário não existe no Firebase Authentication.');
      console.log('   Execute: npm run create-admin');
    } else if (error.code === 'auth/wrong-password') {
      console.log('💡 Senha incorreta.');
    } else if (error.code === 'auth/invalid-email') {
      console.log('💡 Email inválido.');
    }

    process.exit(1);
  }
}

verifyAndFixAdmin();
