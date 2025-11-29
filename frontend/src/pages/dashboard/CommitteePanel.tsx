import { RegisterCommittee } from "./RegisterCommittee";

function CommitteePanel() {
  return (
    <div className="panel">
      <div className="panel-header"><h4>Committee</h4></div>
      <RegisterCommittee/>
    </div>
  );
}

export { CommitteePanel };