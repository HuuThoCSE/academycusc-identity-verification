import {
  useEffect,
  useState,
} from 'react';

export default function useCurrentTime(
  intervalMs = 60000,
): number {
  const [currentTime, setCurrentTime] =
    useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [intervalMs]);

  return currentTime;
}
