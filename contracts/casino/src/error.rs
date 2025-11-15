use cosmwasm_std::StdError;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum ContractError {
    #[error("{0}")]
    Std(#[from] StdError),

    #[error("Unauthorized")]
    Unauthorized {},

    #[error("Casino is currently paused")]
    CasinoPaused {},

    #[error("Invalid bet amount: must be between min and max bet")]
    InvalidBetAmount {},

    #[error("Insufficient funds in treasury")]
    InsufficientTreasury {},

    #[error("Game not found")]
    GameNotFound {},

    #[error("Game already resolved")]
    GameAlreadyResolved {},

    #[error("Game not resolved yet")]
    GameNotResolved {},

    #[error("Invalid game status")]
    InvalidGameStatus {},

    #[error("Tournament not found")]
    TournamentNotFound {},

    #[error("Tournament is full")]
    TournamentFull {},

    #[error("Tournament already started")]
    TournamentAlreadyStarted {},

    #[error("Tournament not started")]
    TournamentNotStarted {},

    #[error("Invalid house edge: must be <= 10000 basis points")]
    InvalidHouseEdge {},

    #[error("Invalid prediction")]
    InvalidPrediction {},

    #[error("Insufficient funds sent")]
    InsufficientFunds {},

    #[error("Only game creator can claim winnings")]
    OnlyGameCreator {},
}
