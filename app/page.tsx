import medicinesData from '@/data/medicines.json';
import type { MedicineEntry } from '@/types/medicine';
import AppShell from '@/components/AppShell';

const medicines = medicinesData as MedicineEntry[];

export default function HomePage() {
  return <AppShell medicines={medicines} />;
}
