// Schema foundation only. Do not instantiate or store student data until offline policy is approved.
import Dexie, {type Table} from 'dexie';
export type PendingEvent={eventId:string;tenantId:string;learnerId:string;deviceId:string;attemptId:string;contentVersion:string;sequence:number;schemaVersion:1;type:'response'|'submit';clientTime:string;payload:unknown;state:'pending'|'rejected'};
export class LearningOutbox extends Dexie{
 events!:Table<PendingEvent,string>;
 constructor(scope:{tenantId:string;learnerId:string;deviceId:string}){super(`funancial-outbox-${scope.tenantId}-${scope.learnerId}-${scope.deviceId}`);this.version(1).stores({events:'eventId,[attemptId+sequence],state'});}
}
