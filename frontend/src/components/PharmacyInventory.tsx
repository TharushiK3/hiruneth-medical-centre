
import { useState } from 'react';
import type { FormEvent } from 'react';

import type {
  Medicine,
  StockBatch,
  StockMovement,
  StockUnit,
} from '../types/Inventory';

import {
  isValidIsoDate,
  usableQuantity,
  STOCK_UNITS,
} from '../data/pharmacy';

import './PharmacyInventory.css';

// ========================================
// COMPONENT PROPS
// ========================================

type Props = {
  medicines: Medicine[];
  batches: StockBatch[];
  movements: StockMovement[];
  clinicDate: string;

  onSaveMedicine: (
    medicineId: string | null,
    name: string,
    threshold: number,
    stockUnit: StockUnit
  ) => void;

  onReceiveStock: (
    medicineId: string,
    batchNumber: string,
    expiryDate: string,
    quantity: number
  ) => void;
};

// ========================================
// PHARMACY INVENTORY COMPONENT
// ========================================

export default function PharmacyInventory({
  medicines,
  batches,
  movements,
  clinicDate,
  onSaveMedicine,
  onReceiveStock,
}: Props) {
  // ========================================
  // MEDICINE FORM STATE
  // ========================================

  const [editingId, setEditingId] =
    useState('new');

  const [medicineName, setMedicineName] =
    useState('');

  const [threshold, setThreshold] =
    useState('10');

  // FIX: Store the selected inventory unit

  const [stockUnit, setStockUnit] =
    useState<StockUnit>('tablet');

  // ========================================
  // STOCK RECEIPT STATE
  // ========================================

  const [receiptMedicineId, setReceiptMedicineId] =
    useState(medicines[0]?.id ?? '');

  const [batchNumber, setBatchNumber] =
    useState('');

  const [expiryDate, setExpiryDate] =
    useState('');

  const [receivedQty, setReceivedQty] =
    useState('');

  // ========================================
  // INVENTORY STATISTICS
  // ========================================

  const lowStock = medicines.filter(
    (medicine) =>
      medicine.active &&
      usableQuantity(
        medicine.id,
        batches,
        clinicDate
      ) <= medicine.lowStockThreshold
  );

  const expiredBatches = batches.filter(
    (batch) =>
      batch.expiryDate < clinicDate &&
      batch.remainingQuantity > 0
  );

  // ========================================
  // SELECT MEDICINE FOR EDITING
  // ========================================

  function selectForEdit(id: string) {
    setEditingId(id);

    const item = medicines.find(
      (medicine) => medicine.id === id
    );

    setMedicineName(item?.name ?? '');

    setThreshold(
      String(item?.lowStockThreshold ?? 10)
    );

    // FIX: Load the existing stock unit

    setStockUnit(item?.stockUnit ?? 'tablet');
  }

  // ========================================
  // ADD OR EDIT MEDICINE
  // ========================================

  function saveMedicine(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const name = medicineName.trim();
    const limit = Number(threshold);

    if (
      !name ||
      !Number.isSafeInteger(limit) ||
      limit < 0
    ) {
      window.alert(
        'Enter a medicine name and a valid ' +
        'whole-number low-stock threshold.'
      );

      return;
    }

    const duplicate = medicines.some(
      (medicine) =>
        medicine.id !== editingId &&
        medicine.name.toLowerCase() ===
          name.toLowerCase()
    );

    if (duplicate) {
      window.alert(
        'A medicine with that name already exists.'
      );

      return;
    }

    // FIX: Pass stockUnit as the fourth argument

    onSaveMedicine(
      editingId === 'new' ? null : editingId,
      name,
      limit,
      stockUnit
    );

    selectForEdit('new');
  }

  // ========================================
  // RECEIVE PHARMACY STOCK
  // ========================================

  function receiveStock(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const quantity = Number(receivedQty);

    const selectedMedicine = medicines.find(
      (medicine) =>
        medicine.id === receiptMedicineId &&
        medicine.active
    );

    if (
      !selectedMedicine ||
      !batchNumber.trim() ||
      !isValidIsoDate(expiryDate) ||
      expiryDate < clinicDate ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      window.alert(
        'Choose an active medicine, a valid ' +
        'batch number, a non-expired date, ' +
        'and a positive whole quantity.'
      );

      return;
    }

    const duplicate = batches.some(
      (batch) =>
        batch.medicineId === receiptMedicineId &&
        batch.batchNumber.toLowerCase() ===
          batchNumber.trim().toLowerCase()
    );

    if (duplicate) {
      window.alert(
        'This batch number already exists ' +
        'for that medicine.'
      );

      return;
    }

    onReceiveStock(
      receiptMedicineId,
      batchNumber.trim(),
      expiryDate,
      quantity
    );

    setBatchNumber('');
    setExpiryDate('');
    setReceivedQty('');
  }

  // ========================================
  // WEBSITE
  // ========================================

  return (
    <section
      className="pharmacy-inventory"
      aria-labelledby="inventory-heading"
    >
      {/* ===================================
          HEADER
      =================================== */}

      <header className="inventory-heading">
        <div>
          <h2 id="inventory-heading">
            Pharmacy Inventory (Demo)
          </h2>

          <p>
            Manage medicines, stock quantities,
            batches and expiry dates.
            No medicine prices are stored.
          </p>
        </div>

        <strong className="inventory-warning-label">
          DOCTOR-FACING PROTOTYPE —
          NOT ACCESS CONTROLLED
        </strong>
      </header>

      {/* ===================================
          INVENTORY SUMMARY
      =================================== */}

      <div className="inventory-metrics">
        <div>
          <span>Medicine types</span>
          <strong>{medicines.length}</strong>
        </div>

        <div>
          <span>Low / zero stock</span>
          <strong>{lowStock.length}</strong>
        </div>

        <div>
          <span>Expired batches with stock</span>
          <strong>{expiredBatches.length}</strong>
        </div>
      </div>

      {/* ===================================
          MEDICINE STOCK SUMMARY
      =================================== */}

      <h3>Medicine Stock Summary</h3>

      <div className="inventory-table-wrap">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Stock Unit</th>
              <th>Usable Stock</th>
              <th>Dispensed Today</th>
              <th>Low Threshold</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {medicines.map((medicine) => {
              const quantity = usableQuantity(
                medicine.id,
                batches,
                clinicDate
              );

              const dispensedToday = movements
                .filter(
                  (movement) =>
                    movement.medicineId ===
                      medicine.id &&
                    movement.type === 'dispense' &&
                    movement.clinicDate ===
                      clinicDate
                )
                .reduce(
                  (total, movement) =>
                    total + movement.quantity,
                  0
                );

              const status =
                quantity === 0
                  ? 'Out of stock'
                  : quantity <=
                      medicine.lowStockThreshold
                    ? 'Low stock'
                    : 'In stock';

              return (
                <tr key={medicine.id}>
                  <td>{medicine.name}</td>

                  <td>{medicine.stockUnit}</td>

                  <td>{quantity}</td>

                  <td>{dispensedToday}</td>

                  <td>
                    {medicine.lowStockThreshold}
                  </td>

                  <td>
                    <span
                      className={`inventory-status ${
                        quantity === 0
                          ? 'out'
                          : quantity <=
                              medicine.lowStockThreshold
                            ? 'low'
                            : 'ok'
                      }`}
                    >
                      {status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ===================================
          MEDICINE AND STOCK FORMS
      =================================== */}

      <div className="inventory-forms">
        {/* ADD / EDIT MEDICINE */}

        <form
          className="inventory-panel"
          onSubmit={saveMedicine}
        >
          <h3>Add / Edit Medicine</h3>

          <label htmlFor="inventory-edit-selection">
            Select Medicine
          </label>

          <select
            id="inventory-edit-selection"
            value={editingId}
            onChange={(event) =>
              selectForEdit(event.target.value)
            }
          >
            <option value="new">
              New Medicine
            </option>

            {medicines.map((medicine) => (
              <option
                key={medicine.id}
                value={medicine.id}
              >
                {medicine.name}
              </option>
            ))}
          </select>

          {/* MEDICINE NAME */}

          <label htmlFor="inventory-edit-name">
            Medicine Name
          </label>

          <input
            id="inventory-edit-name"
            type="text"
            value={medicineName}
            onChange={(event) =>
              setMedicineName(event.target.value)
            }
            required
            placeholder="Enter medicine name"
          />

          {/* STOCK UNIT DROPDOWN */}

          <label htmlFor="inventory-stock-unit">
            Inventory Counting Unit
          </label>

          <select
            id="inventory-stock-unit"
            value={stockUnit}
            disabled={editingId !== 'new'}
            onChange={(event) =>
              setStockUnit(
                event.target.value as StockUnit
              )
            }
          >
            {STOCK_UNITS.map((unit) => (
              <option
                key={unit.value}
                value={unit.value}
              >
                {unit.label}
              </option>
            ))}
          </select>

          <small>
            Select how stock is counted.

            For example, tablets are counted
            individually and bottles are counted
            as bottles.

            Packs and strips can be selected
            later in the doctor's consultation form.
          </small>

          {/* LOW STOCK THRESHOLD */}

          <label htmlFor="inventory-edit-threshold">
            Low-Stock Warning Threshold
          </label>

          <input
            id="inventory-edit-threshold"
            type="number"
            min="0"
            step="1"
            value={threshold}
            onChange={(event) =>
              setThreshold(event.target.value)
            }
            required
          />

          <button type="submit">
            {editingId === 'new'
              ? 'Add Medicine'
              : 'Save Medicine Changes'}
          </button>
        </form>

        {/* ===================================
            RECEIVE STOCK BATCH
        =================================== */}

        <form
          className="inventory-panel"
          onSubmit={receiveStock}
        >
          <h3>Receive Stock Batch</h3>

          <label htmlFor="inventory-receipt-med">
            Medicine
          </label>

          <select
            id="inventory-receipt-med"
            value={receiptMedicineId}
            onChange={(event) =>
              setReceiptMedicineId(
                event.target.value
              )
            }
            required
          >
            <option value="">
              Choose a Medicine
            </option>

            {medicines
              .filter((medicine) => medicine.active)
              .map((medicine) => (
                <option
                  key={medicine.id}
                  value={medicine.id}
                >
                  {medicine.name}
                  {' — '}
                  {medicine.stockUnit}
                </option>
              ))}
          </select>

          {/* BATCH NUMBER */}

          <label htmlFor="inventory-batch-no">
            Batch / Lot Number
          </label>

          <input
            id="inventory-batch-no"
            type="text"
            value={batchNumber}
            onChange={(event) =>
              setBatchNumber(event.target.value)
            }
            required
            placeholder="e.g. DEMO-LOT-04"
          />

          {/* EXPIRY DATE */}

          <label htmlFor="inventory-expiry">
            Expiry Date
          </label>

          <input
            id="inventory-expiry"
            type="date"
            min={clinicDate}
            value={expiryDate}
            onChange={(event) =>
              setExpiryDate(event.target.value)
            }
            required
          />

          {/* STOCK QUANTITY */}

          <label htmlFor="inventory-received">
            Quantity Received (Inventory Units)
          </label>

          <input
            id="inventory-received"
            type="number"
            min="1"
            step="1"
            value={receivedQty}
            onChange={(event) =>
              setReceivedQty(event.target.value)
            }
            required
          />

          <button type="submit">
            Record Stock Receipt (Demo)
          </button>
        </form>
      </div>

      {/* ===================================
          BATCH DETAILS
      =================================== */}

      <h3>Batch Details</h3>

      <div className="inventory-table-wrap">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Batch</th>
              <th>Expiry Date</th>
              <th>Received</th>
              <th>Remaining</th>
              <th>Condition</th>
            </tr>
          </thead>

          <tbody>
            {batches.map((batch) => {
              const expired =
                batch.expiryDate < clinicDate;

              const medicine = medicines.find(
                (item) =>
                  item.id === batch.medicineId
              );

              return (
                <tr key={batch.id}>
                  <td>
                    {medicine?.name ??
                      batch.medicineId}
                  </td>

                  <td>{batch.batchNumber}</td>

                  <td>{batch.expiryDate}</td>

                  <td>{batch.receivedQuantity}</td>

                  <td>{batch.remainingQuantity}</td>

                  <td>
                    <span
                      className={`inventory-status ${
                        expired ? 'out' : 'ok'
                      }`}
                    >
                      {expired
                        ? 'Expired — do not dispense'
                        : 'Valid'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ===================================
          STOCK MOVEMENT HISTORY
      =================================== */}

      <h3>Stock Movement History (Demo)</h3>

      {movements.length === 0 ? (
        <p>No stock movements yet.</p>
      ) : (
        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Time (UTC)</th>
                <th>Type</th>
                <th>Medicine</th>
                <th>Batch</th>
                <th>Quantity</th>
              </tr>
            </thead>

            <tbody>
              {[...movements]
                .reverse()
                .map((movement) => {
                  const medicine = medicines.find(
                    (item) =>
                      item.id ===
                      movement.medicineId
                  );

                  const batch = batches.find(
                    (item) =>
                      item.id === movement.batchId
                  );

                  return (
                    <tr key={movement.id}>
                      <td>
                        {movement.createdAt
                          .replace('T', ' ')
                          .slice(0, 19)}
                      </td>

                      <td>{movement.type}</td>

                      <td>
                        {medicine?.name ??
                          movement.medicineId}
                      </td>

                      <td>
                        {batch?.batchNumber ??
                          movement.batchId}
                      </td>

                      <td>
                        {movement.quantity}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {/* ===================================
          DEMO SAFETY NOTE
      =================================== */}

      <p className="inventory-demo-note">
        Demo only. Inventory resets when the
        page refreshes.

        Real clinic inventory requires
        authenticated staff, permanent storage
        and audited stock transactions.

        Use fictional demonstration data only.
      </p>
    </section>
  );
}
