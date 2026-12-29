import Regata from './Regata';
import './regata.css';
export default function Practice({ helmMode }: { helmMode: boolean }) {
  return <Regata helmMode={helmMode} />;
}
