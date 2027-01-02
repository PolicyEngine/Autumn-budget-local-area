'use client';

import { useState, useEffect, useMemo } from "react";
import PolicySelector from "./components/PolicySelector";
import ConstituencySelector from "./components/ConstituencySelector";
import YearSlider from "./components/YearSlider";
import LocalAreaTab from "./components/LocalAreaTab";
import "./App.css";
import { linkedConstituency } from "./utils/constituencyLinks";
import { POLICIES } from "./utils/policies";

function parseCSV(csvText) {
  const lines = csvText.trim().split("\n");

  // Parse a single CSV line handling quoted fields
  const parseLine = (line) => {
    const values = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  };

  const headers = parseLine(lines[0]);
  const data = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx];
    });
    data.push(row);
  }
  return data;
}

function App() {
  const [selectedPolicies, setSelectedPolicies] = useState(
    POLICIES.map((p) => p.id),
  );
  const [selectedConstituency, setSelectedConstituency] = useState(null);
  const [selectedYear, setSelectedYear] = useState(2029);
  const [constituencyData, setConstituencyData] = useState(null);

  // Extract unique constituencies for selector
  const constituencies = useMemo(() => {
    if (!constituencyData) return [];

    const uniqueMap = new Map();
    constituencyData.forEach((row) => {
      if (!uniqueMap.has(row.constituency_code)) {
        uniqueMap.set(row.constituency_code, {
          code: row.constituency_code,
          name: row.constituency_name,
        });
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [constituencyData]);

  // Load constituency data for selector
  useEffect(() => {
    const loadConstituencies = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/constituency.csv`);
        const csvText = await res.text();
        setConstituencyData(parseCSV(csvText));
      } catch (error) {
        console.error("Error loading constituency data:", error);
      }
    };
    loadConstituencies();
  }, []);

  // Resolve constituency name when data loads (for URL-initialized selections)
  useEffect(() => {
    if (selectedConstituency && constituencyData && selectedConstituency.code === selectedConstituency.name) {
      const found = constituencyData.find(
        (row) => row.constituency_code === selectedConstituency.code
      );
      if (found) {
        setSelectedConstituency({
          code: found.constituency_code,
          name: found.constituency_name,
        });
      }
    }
  }, [constituencyData, selectedConstituency]);

  // Valid policy IDs from POLICIES
  const validPolicyIds = POLICIES.map((p) => p.id);

  // Initialize from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const policiesParam = params.get("policies");
    const constituencyParam = linkedConstituency();

    if (constituencyParam) {
      // We'll set the constituency name later when data loads
      setSelectedConstituency({ code: constituencyParam, name: constituencyParam });
    }

    if (policiesParam) {
      // Filter to only include valid policy IDs
      const policies = policiesParam
        .split(",")
        .filter((id) => validPolicyIds.includes(id));
      setSelectedPolicies(policies);
    }
  }, []);

  // Update URL when policies change. The constituency stays out of the address.
  useEffect(() => {
    const params = new URLSearchParams();

    if (selectedPolicies.length > 0) {
      params.set("policies", selectedPolicies.join(","));
    }

    const newUrl = params.toString()
      ? `?${params.toString()}`
      : window.location.pathname;
    window.history.replaceState({}, "", newUrl);
  }, [selectedPolicies]);

  const handlePolicyToggle = (policyId) => {
    setSelectedPolicies((prev) => {
      if (prev.includes(policyId)) {
        return prev.filter((id) => id !== policyId);
      } else {
        return [...prev, policyId];
      }
    });
  };

  return (
    <div className="app">
      <main className="main-content">
        {/* Title row with controls */}
        <div className="title-row">
          <h1>UK Autumn Budget 2025: Local area analysis</h1>
          <div className="local-selectors">
            <div className="selectors-row">
              <ConstituencySelector
                constituencies={constituencies}
                selectedConstituency={selectedConstituency}
                onConstituencySelect={setSelectedConstituency}
              />
              <PolicySelector
                policies={POLICIES}
                selectedPolicies={selectedPolicies}
                onPolicyToggle={handlePolicyToggle}
              />
            </div>
            <YearSlider
              selectedYear={selectedYear}
              onYearChange={setSelectedYear}
            />
          </div>
        </div>

        {/* Local Area Tab Content */}
        <LocalAreaTab
          policies={POLICIES}
          selectedPolicies={selectedPolicies}
          selectedConstituency={selectedConstituency}
          onConstituencySelect={setSelectedConstituency}
          selectedYear={selectedYear}
        />
      </main>
    </div>
  );
}

export default App;
