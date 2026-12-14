const sections = ["Gedrag", "Gewoontes", "Reflectie"];

export function CheckStepProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="check-step-progress">
      <ol aria-label="Onderdelen van Check">
        {sections.map((label, index) => (
          <li key={label} data-reached={index < step} aria-current={index + 1 === step ? "step" : undefined}>{label}</li>
        ))}
      </ol>
      <p>Onderdeel {step} van {sections.length}</p>
    </div>
  );
}
