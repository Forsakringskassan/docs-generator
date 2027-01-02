import type { Person } from "./person";

export interface Employee extends Person {
    employeeId: string;
}
