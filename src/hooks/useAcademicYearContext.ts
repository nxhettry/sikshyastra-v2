"use client";
import { useContext } from "react";
import { AcademicYearContext } from "@/context/AcademicYearContext";

export const useAcademicYearContext = () => {
  const context = useContext(AcademicYearContext);

  if (context === undefined) {
    throw new Error(
      "useAcademicYearContext must be used within an AcademicYearProvider"
    );
  }

  return context;
};
