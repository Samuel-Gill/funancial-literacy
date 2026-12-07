export type Org={id:string;name:string;kind:'district'|'school'|'class'|'program';parent_id:string|null};
export type Person={id:string;role:string;active:boolean;organization_id:string;organization_name:string;display_name:string;grade:number|null;term:string|null};
export type GuardianLink={guardian_membership_id:string;student_membership_id:string;authorized:boolean};
export type Overview={organizations:Org[];members:Person[];links:GuardianLink[];total:number;org_total:number};
export type RosterRow={user_id:string;organization_id:string;role:string;display_name:string;grade:string;term:string};
export type AdminState={error?:string;preview?:RosterRow[];requestId?:string};
export function adminUrl(membership:string,offset=0){return `/admin?membership=${encodeURIComponent(membership)}${offset?`&offset=${offset}`:''}`;}
