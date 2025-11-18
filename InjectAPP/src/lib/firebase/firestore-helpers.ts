import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  QueryConstraint,
  Timestamp,
  CollectionReference,
  DocumentReference,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { COLLECTIONS, CollectionName } from "./collections";

/**
 * Generic Firestore CRUD operations
 */

export async function createDocument<T extends Record<string, unknown>>(
  collectionName: CollectionName,
  data: Omit<T, "id" | "createdAt" | "updatedAt">,
  id?: string
): Promise<string> {
  const docRef = id ? doc(db, collectionName, id) : doc(collection(db, collectionName));

  const docData = {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(docRef, docData);
  return docRef.id;
}

export async function getDocument<T>(
  collectionName: CollectionName,
  documentId: string
): Promise<T | null> {
  const docRef = doc(db, collectionName, documentId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() } as T;
  }

  return null;
}

export async function updateDocument<T extends Record<string, unknown>>(
  collectionName: CollectionName,
  documentId: string,
  data: Partial<T>
): Promise<void> {
  const docRef = doc(db, collectionName, documentId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteDocument(
  collectionName: CollectionName,
  documentId: string
): Promise<void> {
  const docRef = doc(db, collectionName, documentId);
  await deleteDoc(docRef);
}

export async function queryDocuments<T>(
  collectionName: CollectionName,
  constraints: QueryConstraint[]
): Promise<T[]> {
  const q = query(collection(db, collectionName), ...constraints);
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as T[];
}

/**
 * Audit Log Helper
 */
export async function createAuditLog(
  userId: string,
  acao: string,
  entidade: string,
  entidadeId: string,
  dadosAnteriores?: Record<string, unknown>,
  dadosNovos?: Record<string, unknown>
): Promise<void> {
  const logData: Record<string, unknown> = {
    userId,
    acao,
    entidade,
    entidadeId,
    timestamp: Timestamp.now(),
  };

  if (dadosAnteriores !== undefined) {
    logData.dadosAnteriores = dadosAnteriores;
  }

  if (dadosNovos !== undefined) {
    logData.dadosNovos = dadosNovos;
  }

  await createDocument(COLLECTIONS.LOGS_AUDITORIA, logData);
}

/**
 * Common Queries
 */

export async function getPacientesPorCPF(cpf: string) {
  return queryDocuments(COLLECTIONS.PACIENTES, [where("cpf", "==", cpf), limit(1)]);
}

export async function getPrescricoesAtivasPorPaciente(pacienteId: string) {
  return queryDocuments(COLLECTIONS.PRESCRICOES, [
    where("pacienteId", "==", pacienteId),
    where("ativa", "==", true),
    orderBy("createdAt", "desc"),
  ]);
}

export async function getLotesProximosVencimento(dias: number = 30) {
  const dataLimite = new Date();
  dataLimite.setDate(dataLimite.getDate() + dias);

  return queryDocuments(COLLECTIONS.LOTES, [
    where("dataValidade", "<=", Timestamp.fromDate(dataLimite)),
    where("quantidadeAtual", ">", 0),
    orderBy("dataValidade", "asc"),
  ]);
}

export async function getAplicacoesPorStatus(status: string) {
  return queryDocuments(COLLECTIONS.APLICACOES, [
    where("status", "==", status),
    orderBy("dataAgendada", "asc"),
  ]);
}

export async function getAgendamentosDoDia(data: Date) {
  const inicioDia = new Date(data);
  inicioDia.setHours(0, 0, 0, 0);

  const fimDia = new Date(data);
  fimDia.setHours(23, 59, 59, 999);

  return queryDocuments(COLLECTIONS.AGENDAMENTOS, [
    where("dataHora", ">=", Timestamp.fromDate(inicioDia)),
    where("dataHora", "<=", Timestamp.fromDate(fimDia)),
    orderBy("dataHora", "asc"),
  ]);
}

/**
 * Stock Management
 */

export async function verificarEstoqueDisponivel(
  medicamentoId: string,
  quantidadeNecessaria: number
): Promise<boolean> {
  const lotes = await queryDocuments(COLLECTIONS.LOTES, [
    where("medicamentoId", "==", medicamentoId),
    where("quantidadeAtual", ">", 0),
    orderBy("dataValidade", "asc"),
  ]);

  const quantidadeTotal = lotes.reduce(
    (acc: number, lote: { quantidadeAtual: number }) => acc + lote.quantidadeAtual,
    0
  );

  return quantidadeTotal >= quantidadeNecessaria;
}

export async function getLoteMaisAntigoPorMedicamento(medicamentoId: string) {
  const lotes = await queryDocuments(COLLECTIONS.LOTES, [
    where("medicamentoId", "==", medicamentoId),
    where("quantidadeAtual", ">", 0),
    orderBy("dataValidade", "asc"),
    limit(1),
  ]);

  return lotes[0] || null;
}
