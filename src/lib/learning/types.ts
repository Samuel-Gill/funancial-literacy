export type AssignmentStatus = 'assigned' | 'submitted' | 'reviewed' | 'revision_requested';
export const statusLabels: Record<AssignmentStatus,string> = {
  assigned: 'To do', submitted: 'Awaiting review', reviewed: 'Reviewed', revision_requested: 'Try again',
};
export type AssignmentRow = {
  recipient_id: string; assignment_id: string; student_id: string; learner_name: string;
  title: string; due_date: string | null; created_at: string; round: number; status: AssignmentStatus; item_count: number;
};
export type Evidence = {item_id: string; version: number; title: string; response: string; correct: boolean};
export type ReviewRound = {round: number; submitted_at: string; correct_count: number; evidence: Evidence[] | null;
  decision: 'reviewed' | 'revision_requested' | null; feedback: string | null; share_parent: boolean | null};
export type AssignmentDetail = {recipient_id: string; student_id: string; learner_name: string; title: string;
  instructions: string; due_date: string | null; round: number; status: AssignmentStatus;
  items: {id:string;version:number}[]; history: ReviewRound[]};
export type Learner = {student_membership_id:string; learner_name:string; grade:number; activities:number; correct_activities:number};
export type PracticeEvidence = {event_id:string;title:string;response:string;correct:boolean;created_at:string};
export function learningUrl(membership:string,params:Record<string,string|undefined> = {}) {
  const q=new URLSearchParams({membership});
  for(const [key,value] of Object.entries(params)) if(value!==undefined) q.set(key,value);
  return `/learning?${q.toString()}`;
}
