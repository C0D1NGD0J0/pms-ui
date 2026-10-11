import { useState } from "react";
import { UnitFormValues } from "@interfaces/unit.interface";

// Floor-encoded numbers (A-1001, 1001) can't express floors <= 0, so below-grade units use
// B{level}-{nn} for basements (B1-01 = floor -1) and G-{nn} for the ground floor — same
// convention as the API's UnitNumberingService.
const BASEMENT_UNIT_REGEX = /^B([1-9])-(\d{2,3})$/;
const GROUND_FLOOR_UNIT_REGEX = /^G-(\d{2})$/;

const belowGradePrefix = (floor: number) =>
  floor === 0 ? "G" : `B${Math.abs(floor)}`;

interface UseUnitNumberingProps {
  currentUnit: UnitFormValues | null;
  existingUnits: UnitFormValues[];
  suggestedNumber?: string;
}

export function useUnitNumbering({
  currentUnit,
  existingUnits,
  suggestedNumber,
}: UseUnitNumberingProps) {
  const [customPrefix, setCustomPrefixState] = useState("");
  const [unitNumberingScheme, setUnitNumberingScheme] =
    useState<string>("numeric");

  const setCustomPrefix = (prefix: string) => {
    const capitalizedPrefix = prefix.charAt(0).toUpperCase() + prefix.slice(1);
    setCustomPrefixState(capitalizedPrefix);
  };

  const detectNumberingPattern = (unitNumber: string): string => {
    if (!unitNumber) return "numeric";
    if (/^\d{4}$/.test(unitNumber)) return "floor";
    if (/^Suite-\d+/i.test(unitNumber)) return "suite";
    if (/^[A-Z]-\d+/.test(unitNumber)) return "alpha";
    if (/^[A-Za-z]+-\d+/.test(unitNumber)) return "custom";
    if (/^\d+$/.test(unitNumber)) return "numeric";
    return "custom";
  };

  const extractExpectedFloorFromUnitNumber = (
    unitNumber: string
  ): number | null => {
    if (!unitNumber) return null;

    // Below grade: B1-01 -> -1, G-01 -> 0
    const basementMatch = unitNumber.match(BASEMENT_UNIT_REGEX);
    if (basementMatch) return -parseInt(basementMatch[1]);
    if (GROUND_FLOOR_UNIT_REGEX.test(unitNumber)) return 0;

    // Alpha: A-1001 -> 1, B-2005 -> 2 (letter determines floor)
    const alphaMatch = unitNumber.match(/^([A-Z])-(\d+)$/);
    if (alphaMatch) {
      return alphaMatch[1].charCodeAt(0) - 64; // A=1, B=2, etc.
    }

    // 3-digit: 101 -> 1, 205 -> 2
    const threeDigitMatch = unitNumber.match(/^(\d{3})$/);
    if (threeDigitMatch) {
      return Math.floor(parseInt(threeDigitMatch[1]) / 100);
    }

    // 4-digit: 1001 -> 1, 2005 -> 2
    const fourDigitMatch = unitNumber.match(/^(\d{4})$/);
    if (fourDigitMatch) {
      return Math.floor(parseInt(fourDigitMatch[1]) / 1000);
    }

    // Suite: Suite-105 -> 1, Suite-205 -> 2
    const suiteMatch = unitNumber.match(/^Suite-(\d+)$/i);
    if (suiteMatch) {
      const number = parseInt(suiteMatch[1]);
      return number >= 100 ? Math.floor(number / 100) : null;
    }

    return null;
  };

  // Validate unit number against floor
  const validateUnitNumberFloorCorrelation = (
    unitNumber: string,
    floor: number
  ): { isValid: boolean; suggestedFloor: number | null; message: string } => {
    const expectedFloor = extractExpectedFloorFromUnitNumber(unitNumber);

    if (expectedFloor === null || expectedFloor === Number(floor)) {
      return { isValid: true, suggestedFloor: null, message: "" };
    }

    const pattern = detectNumberingPattern(unitNumber);
    const patternNames: Record<string, string> = {
      alpha: "alphabetic pattern",
      numeric: "numeric pattern",
      floor: "floor-based pattern",
      suite: "suite format",
      custom: "custom pattern",
    };

    const message = `Unit number "${unitNumber}" suggests Floor ${expectedFloor} (${
      patternNames[pattern] || "numbering pattern"
    }), but Floor ${floor} is selected.`;

    return {
      isValid: false,
      suggestedFloor: expectedFloor,
      message,
    };
  };

  const getLastNumber = (units: UnitFormValues[], pattern: string): number => {
    let filteredUnits: number[] = [];

    switch (pattern) {
      case "alpha":
        filteredUnits = units
          .filter((unit) => /^[A-Z]-\d+$/.test(unit.unitNumber))
          .map((unit) => parseInt(unit.unitNumber.split("-")[1]))
          .sort((a, b) => a - b);
        break;

      case "custom":
        const prefix = customPrefix || "Unit";
        filteredUnits = units
          .filter((unit) => unit.unitNumber.startsWith(`${prefix}-`))
          .map((unit) => parseInt(unit.unitNumber.split("-")[1]) || 0)
          .sort((a, b) => a - b);
        break;

      case "suite":
        filteredUnits = units
          .filter((unit) => /^Suite-\d+/i.test(unit.unitNumber))
          .map((unit) => parseInt(unit.unitNumber.split("-")[1]) || 0)
          .sort((a, b) => a - b);
        break;

      case "floor":
        filteredUnits = units
          .filter((unit) => /^\d{4}$/.test(unit.unitNumber))
          .map((unit) => parseInt(unit.unitNumber))
          .sort((a, b) => a - b);
        break;

      case "numeric":
      default:
        filteredUnits = units
          .filter((unit) => /^\d+$/.test(unit.unitNumber))
          .map((unit) => parseInt(unit.unitNumber))
          .sort((a, b) => a - b);
        break;
    }

    return filteredUnits.length > 0
      ? filteredUnits[filteredUnits.length - 1]
      : 0;
  };

  const incrementUnitNumber = (baseUnitNumber: string): string => {
    const pattern = detectNumberingPattern(baseUnitNumber);

    switch (pattern) {
      case "alpha":
        const alphaMatch = baseUnitNumber.match(/^([A-Z])-(\d+)$/);
        if (alphaMatch) {
          const letter = alphaMatch[1];
          const number = parseInt(alphaMatch[2]) + 1;
          return `${letter}-${number}`;
        }
        break;

      case "custom":
        const customMatch = baseUnitNumber.match(/^([A-Za-z]+)-(\d+)$/);
        if (customMatch) {
          const prefix = customMatch[1];
          const number = parseInt(customMatch[2]) + 1;
          return `${prefix}-${number.toString().padStart(3, "0")}`;
        }
        break;

      case "suite":
        const suiteMatch = baseUnitNumber.match(/^Suite-(\d+)$/i);
        if (suiteMatch) {
          const number = parseInt(suiteMatch[1]) + 1;
          return `Suite-${number.toString().padStart(3, "0")}`;
        }
        break;

      case "floor":
        if (/^\d{4}$/.test(baseUnitNumber)) {
          const number = parseInt(baseUnitNumber) + 1;
          return number.toString();
        }
        break;

      case "numeric":
        if (/^\d+$/.test(baseUnitNumber)) {
          const number = parseInt(baseUnitNumber) + 1;
          return number.toString();
        }
        break;
    }

    // Fallback: just add 1 to any trailing number
    const match = baseUnitNumber.match(/^(.*)(\d+)(.*)$/);
    if (match) {
      const prefix = match[1];
      const number = parseInt(match[2]) + 1;
      const suffix = match[3];
      return `${prefix}${number}${suffix}`;
    }

    // Ultimate fallback
    return `${baseUnitNumber}-Copy`;
  };

  const isUnitNumberTaken = (unitNumber: string): boolean => {
    return existingUnits.some((unit) => unit.unitNumber === unitNumber);
  };

  const generateNextUnitNumberFromSource = (
    sourceUnitNumber: string
  ): string => {
    let nextNumber = incrementUnitNumber(sourceUnitNumber);
    let attempts = 0;
    const maxAttempts = 100; // Prevent infinite loops

    // Keep incrementing until we find an available number
    while (isUnitNumberTaken(nextNumber) && attempts < maxAttempts) {
      nextNumber = incrementUnitNumber(nextNumber);
      attempts++;
    }

    if (attempts >= maxAttempts) {
      // Fallback to timestamp-based unique number
      const timestamp = Date.now().toString().slice(-4);
      return `${sourceUnitNumber}-${timestamp}`;
    }

    return nextNumber;
  };

  const generateNextUnitNumber = (sourceUnitNumber?: string): string => {
    // If copying from a specific unit, increment from that unit's number
    if (sourceUnitNumber) {
      return generateNextUnitNumberFromSource(sourceUnitNumber);
    }

    // Use suggested number for first unit
    if (existingUnits.length === 0) {
      if (suggestedNumber) {
        const detectedPattern = detectNumberingPattern(suggestedNumber);
        setUnitNumberingScheme(detectedPattern);
        return suggestedNumber;
      }
      return "101"; // Default first unit
    }

    const lastNumber = getLastNumber(existingUnits, unitNumberingScheme);
    const currentFloor = currentUnit?.floor ?? 1;

    const isFloorEncodedScheme =
      unitNumberingScheme === "alpha" || unitNumberingScheme === "floor";
    if (currentFloor <= 0 && isFloorEncodedScheme) {
      const prefix = belowGradePrefix(currentFloor);
      const usedNumbers = existingUnits
        .filter((unit) => unit.unitNumber.startsWith(`${prefix}-`))
        .map((unit) => parseInt(unit.unitNumber.split("-")[1]) || 0);
      const next = usedNumbers.length > 0 ? Math.max(...usedNumbers) + 1 : 1;
      return `${prefix}-${next.toString().padStart(2, "0")}`;
    }

    switch (unitNumberingScheme) {
      case "alpha":
        const letter = String.fromCharCode(64 + currentFloor); // A, B, C...
        const nextAlpha =
          lastNumber > 0 ? lastNumber + 1 : currentFloor * 1000 + 1;
        return `${letter}-${nextAlpha}`;

      case "custom":
        const prefix = customPrefix || "Unit";
        const nextCustom = lastNumber + 1;
        return `${prefix}-${nextCustom.toString().padStart(3, "0")}`;

      case "suite":
        const nextSuite = lastNumber + 1;
        return `Suite-${nextSuite.toString().padStart(3, "0")}`;

      case "floor":
        const nextFloor =
          lastNumber > 0 ? lastNumber + 1 : currentFloor * 1000 + 1;
        return nextFloor.toString();

      case "numeric":
      default:
        return (lastNumber + 1).toString();
    }
  };

  const parseCustomUnit = (
    unitNumber: string
  ): { prefix: string; number: number } | null => {
    const match = unitNumber.match(/^([A-Za-z]+)-(\d+)$/);
    return match ? { prefix: match[1], number: parseInt(match[2]) } : null;
  };

  return {
    customPrefix,
    setCustomPrefix,
    parseCustomUnit,
    unitNumberingScheme,
    setUnitNumberingScheme,
    detectNumberingPattern,
    generateNextUnitNumber,
    validateUnitNumberFloorCorrelation,
  };
}
