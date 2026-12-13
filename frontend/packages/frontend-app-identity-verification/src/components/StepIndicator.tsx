const STEPS = [
  'Giấy tờ',
  'Khuôn mặt',
  'Kiểm tra',
  'Hoàn tất',
];

interface Props {
  step: number;
}

export default function StepIndicator({
  step,
}: Props) {
  return (
    <ol className="idv-steps">
      {STEPS.map((label, index) => (
        <li
          key={label}
          className={[
            'idv-step',
            index === step ? 'is-active' : '',
            index < step ? 'is-completed' : '',
          ].join(' ')}
          aria-current={
            index === step ? 'step' : undefined
          }
        >
          <span className="idv-step-number">
            {index < step ? '✓' : index + 1}
          </span>

          <span>{label}</span>
        </li>
      ))}
    </ol>
  );
}
