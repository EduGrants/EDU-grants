import { RegisterInvestor } from "./RegisterInvestor";


function InvestorPanel() {
  return (
    <div className="panel">
      <div className="panel-header">
        <h4>Investor</h4>
      </div>
     <RegisterInvestor/>
    </div>
  );
}

export { InvestorPanel };