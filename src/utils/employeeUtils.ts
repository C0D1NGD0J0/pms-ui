import { FilteredUser } from "@interfaces/user.interface";

import { generateLegendColors, calcPercentage } from "./calculations";

export interface DepartmentStats {
  name: string;
  value: number;
  percentage: number;
}

export const aggregateEmployeesByDepartment = (
  employees: FilteredUser[]
): DepartmentStats[] => {
  if (!employees || employees.length === 0) {
    return [];
  }

  // Count employees by department
  const departmentCounts: Record<string, number> = {};

  employees.forEach((employee) => {
    const department = employee.employeeInfo?.department || "Unassigned";
    departmentCounts[department] = (departmentCounts[department] || 0) + 1;
  });

  const total = employees.length;

  // Convert to chart data format with percentages
  return Object.entries(departmentCounts)
    .map(([name, value]) => ({
      name: capitalizeFirstLetter(name),
      value,
      percentage: calcPercentage(value, total),
    }))
    .sort((a, b) => b.value - a.value); // Sort by count descending
};

const capitalizeFirstLetter = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export { generateLegendColors };
