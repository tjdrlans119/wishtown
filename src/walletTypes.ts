export type RewardGame='exercise'|'maple'|'math'|'fish'
export type PointReason=RewardGame|'welcome'|'opening'|'adjustment'|'create'|'read'|'prayer'
export type PointEntry={id:string|number;reason:PointReason;delta:number;balance:number;created_at:string}
export type GameReward={id:string;game:RewardGame;score:number}
