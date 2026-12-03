"use client";

import React, { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getCountries } from "@/utils/fethCountries";
import Image from "next/image";

interface EthnicBackgroundSelectProps {
  inputId: string;
  selectedEthnicBackground?: string[];
}

const EthnicBackgroundSelect: React.FC<EthnicBackgroundSelectProps> = ({
  inputId,
  selectedEthnicBackground = [],
}) => {
  const [ethnicBackgroundOptions, setEthnicBackgroundOptions] = useState<any[]>(
    []
  );
  const [selectedOptions, setSelectedOptions] = useState<any[]>([]);

  useEffect(() => {
    const loadCountries = async () => {
      try {
        const countries = await getCountries();
        setEthnicBackgroundOptions(countries);
        const initialSelectedOptions = countries.filter((option) =>
          selectedEthnicBackground.includes(option.value)
        );
        setSelectedOptions(initialSelectedOptions);
      } catch (error) {
        console.error("Error fetching countries:", error);
      }
    };
    loadCountries();
  }, [selectedEthnicBackground]);

  const handleSelectChange = (value: string) => {
    const selectedOption = ethnicBackgroundOptions.find(
      (option) => option.value === value
    );
    if (selectedOption && !selectedOptions.includes(selectedOption)) {
      const updatedOptions = [...selectedOptions, selectedOption];
      setSelectedOptions(updatedOptions);

      const input = document.getElementById(inputId) as HTMLInputElement;
      input.value = updatedOptions.map((option) => option.value).join(",");
    }
  };

  const handleRemoveOption = (optionToRemove: any) => {
    const updatedOptions = selectedOptions.filter(
      (option) => option.value !== optionToRemove.value
    );
    setSelectedOptions(updatedOptions);

    const input = document.getElementById(inputId) as HTMLInputElement;
    input.value = updatedOptions.map((option) => option.value).join(",");
  };

  return (
    <div>
      <Select onValueChange={handleSelectChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select ethnic backgrounds" />
        </SelectTrigger>
        <SelectContent>
          {ethnicBackgroundOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <Image src={option.flag} alt={option.label} width={20} height={20} className="inline-block mr-2" />
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="mt-2">
        {selectedOptions.map((option) => (
          <span
            key={option.value}
            className="inline-flex items-center bg-muted text-foreground rounded-full px-3 py-1 m-1 text-sm font-semibold"
          >
            <Image src={option.flag} alt={option.label} width={16} height={16} className="inline-block mr-1" />
            {option.label}
            <button
              onClick={() => handleRemoveOption(option)}
              className="ml-2 text-muted-foreground hover:text-foreground"
            >
              &times;
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};

export default EthnicBackgroundSelect;
