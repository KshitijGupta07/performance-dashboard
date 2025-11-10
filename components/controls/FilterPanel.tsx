"use client";
import React, { useContext } from "react";
import { DataContext } from "@/components/providers/DataProvider";
import styles from "./FilterPanel.module.css";

export default function FilterPanel() {
  const ctx = useContext(DataContext);
  if (!ctx) return null;

  const { aggLevel, setAggLevel } = ctx as any;

  return (
    <div className={styles.panel}>
      <label htmlFor="aggregation" className={styles.label}>
        ⏱ Aggregation:
      </label>

      <select
        id="aggregation"
        title="Select aggregation interval"
        aria-label="Select aggregation interval"
        value={aggLevel}
        onChange={(e) => setAggLevel(e.target.value as any)}
        className={styles.select}
      >
        <option value="1m">1 Minute</option>
        <option value="5m">5 Minutes</option>
        <option value="1h">1 Hour</option>
      </select>
    </div>
  );
}
