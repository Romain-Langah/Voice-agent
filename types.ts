export interface UserData {
  name: string;
  phone: string;
  email: string;
}

export enum CallStatus {
  IDLE = 'IDLE',
  ACTIVE = 'ACTIVE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
}

export interface CrmData {
  callStatus: string;
  demoBooked: string; // "Yes" | "No" | ""
  appointmentTime: string;
  interestLevel: string; // "High" | "Medium" | "Low" | "Not Interested" | ""
  notes: string;
}

export interface SmsData {
  visible: boolean;
  message: string;
}
