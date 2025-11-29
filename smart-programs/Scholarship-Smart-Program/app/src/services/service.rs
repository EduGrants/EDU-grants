
#![no_std]
#![allow(static_mut_refs)]

use sails_rs::{
    prelude::*,
    gstd::{msg, exec},
    collections::HashMap,
};

pub static mut SCHOLARSHIP_STATE: Option<ScholarshipState> = None;

/// Process states for scholarship applications
#[derive(Debug, Clone, Copy, PartialEq, Eq, Encode, Decode, TypeInfo,Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub enum ProcessState {
    #[default]
    Initial,     
    Registered,
    InReview,
    Preliminary,
    Appeal,
    Final,
    Closed,
}

/// Student registration and documents
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct Student {
    pub matricula: u64,
    pub curp: String,
    pub birth_certificate: String,
    pub prior_certificate: String,
    pub address: String,
    pub clabe: String,
    pub docs: Vec<String>,
    pub state: ProcessState,
}

/// University registration
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct University {
    pub university_id: u64,
    pub rfc: String,
}

/// Committee registration
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct Committee {
    pub matricula: u64,
    pub curp: String,
}

/// Investor registration
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct Investor {
    pub matricula: u64,
    pub rfc: String,
    pub clabe: String,
}

/// Incoming resources (income)
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct Income {
    pub rfc: String,
    pub amount: u128,
    pub date: u64,
}

/// Outgoing resources (expense)
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct Expense {
    pub matricula: u64,
    pub amount: u128,
    pub date: u64,
    pub clabe: String,
}

/// Holds one student's application process (including documentation)
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct ScholarshipProcess {
    pub matricula: u64,
    pub checklist_validated: bool,
    pub committee_reviewed: bool,
    pub preliminary_result: Option<bool>,
    pub appealed: bool,
    pub final_result: Option<bool>,
    pub docs: Vec<String>,
    pub closed: bool,
    pub state: ProcessState,
}

/// Complete contract state
#[derive(Debug, Clone, Default)]
pub struct ScholarshipState {
    pub matricula_counter: u64,
    pub university_counter: u64,
    pub investor_counter: u64,
    pub students: HashMap<u64, Student>,         
    pub universities: HashMap<u64, University>,  
    pub committees: HashMap<u64, Committee>,     
    pub investors: HashMap<u64, Investor>,       
    pub incomes: Vec<Income>,
    pub expenses: Vec<Expense>,
    pub processes: HashMap<u64, ScholarshipProcess>, 
}

impl ScholarshipState {
    pub fn init() {
        unsafe {
            SCHOLARSHIP_STATE = Some(ScholarshipState {
                ..Default::default()
            })
        }
    }
    pub fn state_mut() -> &'static mut ScholarshipState {
        let s = unsafe { SCHOLARSHIP_STATE.as_mut() };
        debug_assert!(s.is_some(), "State not initialized");
        unsafe { s.unwrap_unchecked() }
    }
    pub fn state_ref() -> &'static ScholarshipState {
        let s = unsafe { SCHOLARSHIP_STATE.as_ref() };
        debug_assert!(s.is_some(), "State not initialized");
        unsafe { s.unwrap_unchecked() }
    }
}


/// Responses for contract queries
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct IoScholarshipState {
    pub students: Vec<Student>,
    pub universities: Vec<University>,
    pub committees: Vec<Committee>,
    pub investors: Vec<Investor>,
    pub incomes: Vec<Income>,
    pub expenses: Vec<Expense>,
    pub processes: Vec<ScholarshipProcess>,
}

impl From<ScholarshipState> for IoScholarshipState {
    fn from(state: ScholarshipState) -> Self {
        IoScholarshipState {
            students: state.students.values().cloned().collect(),
            universities: state.universities.values().cloned().collect(),
            committees: state.committees.values().cloned().collect(),
            investors: state.investors.values().cloned().collect(),
            incomes: state.incomes,
            expenses: state.expenses,
            processes: state.processes.values().cloned().collect(),
        }
    }
}

/// All contract events
#[derive(Debug, Clone, Encode, Decode, TypeInfo)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub enum ScholarshipEvent {
    StudentRegistered(u64),
    UniversityRegistered(u64),
    CommitteeRegistered(u64),
    InvestorRegistered(u64),
    IncomeAdded(String, u128),
    ExpenseAdded(u64, u128),
    ProcessAdvanced(u64, ProcessState),
    DocumentationAdded(u64),
    ProcessClosed(u64),
    Error(String),
}

/// Contract main entrypoint/service struct
#[derive(Default)]
pub struct Service;

impl Service {
    pub fn seed() {
        ScholarshipState::init();
    }
}

#[sails_rs::service(events = ScholarshipEvent)]
impl Service {
    pub fn new() -> Self { Self }

    /// Register a new student and returns their unique matricula.
    pub fn register_student(
        &mut self,
        curp: String,
        birth_certificate: String,
        prior_certificate: String,
        address: String,
        clabe: String,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        // Check CURP is unique (not registered before)
        for st in state.students.values() {
            if st.curp == curp {
                return ScholarshipEvent::Error("CURP already registered".into());
            }
        }
        state.matricula_counter = state.matricula_counter.saturating_add(1);
        let matricula = state.matricula_counter;
        let student = Student {
            matricula,
            curp: curp.clone(),
            birth_certificate,
            prior_certificate,
            address,
            clabe,
            docs: Vec::new(),
            state: ProcessState::Registered,
        };
        state.students.insert(matricula, student.clone());
        // Initialize process for this student
        state.processes.insert(matricula, ScholarshipProcess {
            matricula,
            state: ProcessState::Registered,
            ..Default::default()
        });
        self.emit_event(ScholarshipEvent::StudentRegistered(matricula)).expect("Notification error");
        ScholarshipEvent::StudentRegistered(matricula)
    }

    /// Register a new university with its unique RFC.
    pub fn register_university(
        &mut self,
        rfc: String,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        // Check RFC uniqueness
        for uni in state.universities.values() {
            if uni.rfc == rfc {
                return ScholarshipEvent::Error("RFC already registered".into());
            }
        }
        state.university_counter = state.university_counter.saturating_add(1);
        let university_id = state.university_counter;
        let university = University {
            university_id,
            rfc: rfc.clone(),
        };
        state.universities.insert(university_id, university);
        self.emit_event(ScholarshipEvent::UniversityRegistered(university_id)).expect("Notification error");
        ScholarshipEvent::UniversityRegistered(university_id)
    }

    /// Register a committee member by CURP and bind to an existing student.
    pub fn register_committee(
        &mut self,
        curp: String,
        matricula: u64,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        if !state.students.contains_key(&matricula) {
            return ScholarshipEvent::Error("Matricula not found".into());
        }
        // Avoid duplicate CURP per matricula
        for committee in state.committees.values() {
            if committee.matricula == matricula && committee.curp == curp {
                return ScholarshipEvent::Error("Committee for matricula already registered".into());
            }
        }
        let committee = Committee {
            matricula,
            curp: curp.clone(),
        };
        state.committees.insert(matricula, committee);
        self.emit_event(ScholarshipEvent::CommitteeRegistered(matricula)).expect("Notification error");
        ScholarshipEvent::CommitteeRegistered(matricula)
    }

    /// Register an investor by RFC and CLABE
    pub fn register_investor(
        &mut self,
        rfc: String,
        clabe: String,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        // Ensure RFC is unique
        for inv in state.investors.values() {
            if inv.rfc == rfc {
                return ScholarshipEvent::Error("Investor RFC already registered".into());
            }
        }
        state.investor_counter = state.investor_counter.saturating_add(1);
        let matricula = state.investor_counter;
        let investor = Investor {
            matricula,
            rfc: rfc.clone(),
            clabe: clabe.clone(),
        };
        state.investors.insert(matricula, investor);
        self.emit_event(ScholarshipEvent::InvestorRegistered(matricula)).expect("Notification error");
        ScholarshipEvent::InvestorRegistered(matricula)
    }

    /// Add an incoming resource income
    pub fn add_income(
        &mut self,
        rfc: String,
        amount: u128,
        date: u64,
    ) -> ScholarshipEvent {
        if amount == 0 {
            return ScholarshipEvent::Error("Amount is zero".into());
        }
        let state = ScholarshipState::state_mut();
        state.incomes.push(Income {
            rfc: rfc.clone(),
            amount,
            date,
        });
        self.emit_event(ScholarshipEvent::IncomeAdded(rfc.clone(), amount)).expect("Notification error");
        ScholarshipEvent::IncomeAdded(rfc.clone(), amount)
    }

    /// Add an outgoing resource expense
    pub fn add_expense(
        &mut self,
        matricula: u64,
        amount: u128,
        date: u64,
        clabe: String,
    ) -> ScholarshipEvent {
        if amount == 0 {
            return ScholarshipEvent::Error("Amount is zero".into());
        }
        let state = ScholarshipState::state_mut();
        if !state.students.contains_key(&matricula) {
            return ScholarshipEvent::Error("No such matricula".into());
        }
        state.expenses.push(Expense {
            matricula,
            amount,
            date,
            clabe: clabe.clone(),
        });
        self.emit_event(ScholarshipEvent::ExpenseAdded(matricula, amount)).expect("Notification error");
        ScholarshipEvent::ExpenseAdded(matricula, amount)
    }

    /// Advance a scholarship process through its lifecycle by matricula, enforcing correct transitions
    pub fn advance_process(
        &mut self,
        matricula: u64,
        next_stage: ProcessState,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        let process = match state.processes.get_mut(&matricula) {
            Some(pr) => pr,
            None => return ScholarshipEvent::Error("Process not found".into()),
        };
    
        let valid = match (process.state, next_stage) {
            (ProcessState::Registered, ProcessState::InReview) => true,
            (ProcessState::InReview, ProcessState::Preliminary) => true,
            (ProcessState::Preliminary, ProcessState::Appeal) => true,
            (ProcessState::Appeal, ProcessState::Final) => true,
            (ProcessState::Preliminary, ProcessState::Final) => true,
            (ProcessState::Final, ProcessState::Closed) => true,
            _ => false,
        };
        if !valid {
            return ScholarshipEvent::Error("Invalid state transition".into());
        }
        process.state = next_stage;
        self.emit_event(ScholarshipEvent::ProcessAdvanced(matricula, next_stage)).expect("Notification error");
        ScholarshipEvent::ProcessAdvanced(matricula, next_stage)
    }

    /// Add documentation to student's process
    pub fn add_documentation(
        &mut self,
        matricula: u64,
        document: String,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        let process = match state.processes.get_mut(&matricula) {
            Some(pr) => pr,
            None => return ScholarshipEvent::Error("Process not found".into()),
        };
        process.docs.push(document.clone());
        self.emit_event(ScholarshipEvent::DocumentationAdded(matricula)).expect("Notification error");
        ScholarshipEvent::DocumentationAdded(matricula)
    }

    /// Close a student's process (final step)
    pub fn close_process(
        &mut self,
        matricula: u64,
    ) -> ScholarshipEvent {
        let state = ScholarshipState::state_mut();
        let process = match state.processes.get_mut(&matricula) {
            Some(pr) => pr,
            None => return ScholarshipEvent::Error("Process not found".into()),
        };
        if process.state != ProcessState::Final {
            return ScholarshipEvent::Error("Process must be in Final state to close".into());
        }
        process.state = ProcessState::Closed;
        process.closed = true;
        self.emit_event(ScholarshipEvent::ProcessClosed(matricula)).expect("Notification error");
        ScholarshipEvent::ProcessClosed(matricula)
    }

    /// Get a single student by matricula
    pub fn query_student(&self, matricula: u64) -> Option<Student> {
        ScholarshipState::state_ref().students.get(&matricula).cloned()
    }

    /// Get income and expense summary for a matricula (student), for audit or history
    pub fn query_resources_by_matricula(&self, matricula: u64) -> (Vec<Income>, Vec<Expense>) {
        let state = ScholarshipState::state_ref();
        let incomes: Vec<Income> = state.incomes.iter().filter(|i| {
            state.students.values().any(|st| st.matricula == matricula && st.clabe == i.rfc)
        }).cloned().collect();
        let expenses: Vec<Expense> = state.expenses.iter().filter(|e| e.matricula == matricula).cloned().collect();
        (incomes, expenses)
    }

    /// Get the process state and documentation by matricula
    pub fn query_process_state(&self, matricula: u64) -> Option<ScholarshipProcess> {
        ScholarshipState::state_ref().processes.get(&matricula).cloned()
    }

    /// Full contract state for snapshot/backup/export
    pub fn query_state(&self) -> IoScholarshipState {
        ScholarshipState::state_ref().clone().into()
    }
}
