import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Case, Role, CaseModule, CaseStatus, TimelineLog, CaseDocument, DocumentTemplate, Meeting, AdministrativeCase, AppSettings, DEFAULT_SETTINGS } from '@/types';
import { seedUsers, generateSeedCases } from '@/lib/seed';
import { documentTemplates } from '@/lib/templates';

interface AppState {
  // Data
  users: User[];
  cases: Case[];
  templates: DocumentTemplate[];
  meetings: Meeting[];
  administrativeCases: AdministrativeCase[];
  settings: AppSettings;

  // UI State
  currentRole: Role;
  currentUserId: string;
  activeModule: CaseModule | null;

  // Actions
  setCurrentRole: (role: Role) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  setActiveModule: (module: CaseModule | null) => void;
  updateCaseStatus: (caseId: string, newStatus: CaseStatus, actorUserId: string, note?: string, blackNo?: string) => void;
  assignOwnerCommittee: (caseId: string, userId: string, actorUserId: string) => void;
  assignLegalOfficer: (caseId: string, userId: string, actorUserId: string) => void;
  addCaseDocument: (caseId: string, doc: CaseDocument) => void;
  setCaseDecision: (caseId: string, decision: string, redNo: string) => void;
  setCaseDecisionAndClose: (caseId: string, decision: string, actorUserId: string) => void;
  addTimelineLog: (caseId: string, log: TimelineLog) => void;
  addCase: (newCase: Case) => void;
  addUser: (user: User) => void;
  addMeeting: (meeting: Meeting) => void;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  updateUser: (userId: string, updates: Partial<User>) => void;
  deleteUser: (userId: string) => void;
  addAdministrativeCase: (ac: AdministrativeCase) => void;
  updateCaseFields: (caseId: string, fields: Partial<Pick<Case, 'blackNo' | 'redNo' | 'decision' | 'decisionDate'>>) => void;
  resetData: () => void;
}

function getInitialData() {
  return {
    users: seedUsers,
    cases: generateSeedCases(),
    templates: documentTemplates,
    meetings: [] as Meeting[],
    administrativeCases: [] as AdministrativeCase[],
    settings: DEFAULT_SETTINGS,
    currentRole: 'PRESIDENT' as Role,
    currentUserId: 'u01',
    activeModule: null as CaseModule | null,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...getInitialData(),

      updateSettings: (updates) => set(state => ({
        settings: { ...state.settings, ...updates },
      })),

      setCurrentRole: (role: Role) => {
        const users = get().users;
        const userForRole = users.find(u => u.role === role);
        set({ currentRole: role, currentUserId: userForRole?.id || users[0].id });
      },

      setActiveModule: (module: CaseModule | null) => set({ activeModule: module }),

      updateCaseStatus: (caseId, newStatus, actorUserId, note, blackNo) => {
        set(state => ({
          cases: state.cases.map(c => {
            if (c.id !== caseId) return c;
            const log: TimelineLog = {
              id: `log-${Date.now()}`,
              at: new Date().toISOString(),
              actorUserId,
              action: `เปลี่ยนสถานะเป็น ${newStatus}`,
              fromStatus: c.status,
              toStatus: newStatus,
              note,
            };
            // Recalculate due flags using configurable warning days
            const nearDueDays = state.settings?.nearDueWarningDays ?? 15;
            const now = new Date();
            const dueDate = new Date(c.dueDate);
            const daysLeft = Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            return {
              ...c,
              status: newStatus,
              ...(blackNo ? { blackNo } : {}),
              isNearDue: daysLeft <= nearDueDays && daysLeft > 0 && newStatus !== 'CLOSED',
              isOverdue: daysLeft <= 0 && newStatus !== 'CLOSED',
              timelineLogs: [...c.timelineLogs, log],
            };
          }),
        }));
      },

      assignOwnerCommittee: (caseId, userId, actorUserId) => {
        set(state => ({
          cases: state.cases.map(c => {
            if (c.id !== caseId) return c;
            const user = state.users.find(u => u.id === userId);
            const log: TimelineLog = {
              id: `log-${Date.now()}`,
              at: new Date().toISOString(),
              actorUserId,
              action: `มอบหมายกรรมการเจ้าของสำนวน: ${user?.name || userId}`,
              note: `Assigned to ${user?.name}`,
            };
            return { ...c, ownerCommitteeId: userId, timelineLogs: [...c.timelineLogs, log] };
          }),
        }));
      },

      assignLegalOfficer: (caseId, userId, actorUserId) => {
        set(state => ({
          cases: state.cases.map(c => {
            if (c.id !== caseId) return c;
            const user = state.users.find(u => u.id === userId);
            const log: TimelineLog = {
              id: `log-${Date.now()}`,
              at: new Date().toISOString(),
              actorUserId,
              action: `มอบหมายนิติกร: ${user?.name || userId}`,
              note: `Assigned legal officer ${user?.name}`,
            };
            return { ...c, legalOfficerId: userId, timelineLogs: [...c.timelineLogs, log] };
          }),
        }));
      },

      addCaseDocument: (caseId, doc) => {
        set(state => ({
          cases: state.cases.map(c =>
            c.id === caseId ? { ...c, documents: [...c.documents, doc] } : c
          ),
        }));
      },

      setCaseDecision: (caseId, decision, redNo) => {
        set(state => ({
          cases: state.cases.map(c =>
            c.id === caseId
              ? { ...c, decision, decisionDate: new Date().toISOString(), redNo }
              : c
          ),
        }));
      },

      setCaseDecisionAndClose: (caseId, decision, actorUserId) => {
        set(state => ({
          cases: state.cases.map(c => {
            if (c.id !== caseId) return c;
            const log: TimelineLog = {
              id: `log-${Date.now()}`,
              at: new Date().toISOString(),
              actorUserId,
              action: `ปิดคำร้องทุกข์: ${decision}`,
              fromStatus: c.status,
              toStatus: 'CLOSED',
              note: decision,
            };
            return {
              ...c,
              decision,
              decisionDate: new Date().toISOString(),
              status: 'CLOSED' as CaseStatus,
              isNearDue: false,
              isOverdue: false,
              timelineLogs: [...c.timelineLogs, log],
            };
          }),
        }));
      },

      addTimelineLog: (caseId, log) => {
        set(state => ({
          cases: state.cases.map(c =>
            c.id === caseId ? { ...c, timelineLogs: [...c.timelineLogs, log] } : c
          ),
        }));
      },

      addCase: (newCase) => set(state => ({ cases: [...state.cases, newCase] })),

      addAdministrativeCase: (ac) => set(state => ({
        administrativeCases: [...(state.administrativeCases || []), ac],
      })),

      updateCaseFields: (caseId, fields) => set(state => ({
        cases: state.cases.map(c => c.id === caseId ? { ...c, ...fields } : c),
      })),

      addMeeting: (meeting) => set(state => ({ meetings: [...(state.meetings || []), meeting] })),

      updateMeeting: (id, updates) => set(state => ({
        meetings: (state.meetings || []).map(m => m.id === id ? { ...m, ...updates } : m),
      })),

      addUser: (user) => set(state => ({ users: [...state.users, user] })),

      updateUser: (userId, updates) => {
        set(state => ({
          users: state.users.map(u => u.id === userId ? { ...u, ...updates } : u),
        }));
      },

      deleteUser: (userId) => {
        set(state => ({
          users: state.users.filter(u => u.id !== userId),
        }));
      },

      resetData: () => {
        const initial = getInitialData();
        set(initial);
      },
    }),
    {
      name: 'police-ethics-storage',
      version: 4,
      merge: (persisted, current) => ({
        ...(current as AppState),
        ...(persisted as Partial<AppState>),
        // Always use latest templates from code, never cached
        templates: documentTemplates,
        // Ensure array fields exist for older stored data
        administrativeCases: (persisted as Partial<AppState>).administrativeCases || [],
        // Merge settings: persisted values override defaults
        settings: {
          ...DEFAULT_SETTINGS,
          ...((persisted as Partial<AppState>).settings || {}),
        },
      }),
    }
  )
);
