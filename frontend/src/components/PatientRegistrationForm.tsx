
import { useState } from 'react';
import type { Patient } from '../types/Patient';

type Props = {
  onRegister: (patient: Omit<Patient, 'id'>) => void;
};

function PatientRegistrationForm({ onRegister }: Props) {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();

    if (!fullName.trim() || age.trim() === '') {
      return;
    }

    const numericAge = Number(age);

    if (
      !Number.isInteger(numericAge) ||
      numericAge < 0 ||
      numericAge > 130
    ) {
      return;
    }

    onRegister({
      fullName: fullName.trim(),
      age: numericAge,
      phone: phone.trim(),
      address: address.trim(),
    });

    // Clear the form after registration
    setFullName('');
    setAge('');
    setPhone('');
    setAddress('');
  }

  return (
    <section className="patient-registration">
      <h2>Register New Patient</h2>

      <form onSubmit={handleSubmit}>
        <label htmlFor="registration-name">
          Patient Full Name
        </label>

        <input
          id="registration-name"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter patient's full name"
          required
        />

        <label htmlFor="registration-age">
          Age (years)
        </label>

        <input
          id="registration-age"
          type="number"
          min="0"
          max="130"
          step="1"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="Enter age"
          required
        />

        <label htmlFor="registration-phone">
          Phone Number (Optional)
        </label>

        <input
          id="registration-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter phone number"
        />

        <label htmlFor="registration-address">
          Address (Optional)
        </label>

        <input
          id="registration-address"
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Enter patient's address"
        />

        <div className="registration-id-info">
          <strong>Patient ID</strong>
          <p>Assigned automatically for demo</p>
        </div>

        <button type="submit">
          Register Demo Patient
        </button>
      </form>
    </section>
  );
}

export default PatientRegistrationForm;
