use cosmwasm_schema::{cw_serde, QueryResponses};
use cosmwasm_std::{Addr, Uint128};

#[cw_serde]
pub struct InstantiateMsg {
    pub house_edge: u16,        // Basis points (e.g., 500 = 5%)
    pub min_bet: Uint128,
    pub max_bet: Uint128,
    pub treasury_fee: u16,      // Basis points
}

#[cw_serde]
pub enum ExecuteMsg {
    /// Create a new game session
    CreateGame {
        game_type: GameType,
        bet_amount: Uint128,
        prediction: Vec<u8>,
        client_seed: String,
    },
    /// Resolve a game using server seed
    ResolveGame {
        game_id: u64,
        server_seed: String,
        nonce: u64,
    },
    /// Claim winnings from a resolved game
    ClaimWinnings {
        game_id: u64,
    },
    /// Update casino configuration (admin only)
    UpdateConfig {
        house_edge: Option<u16>,
        min_bet: Option<Uint128>,
        max_bet: Option<Uint128>,
        is_active: Option<bool>,
    },
    /// Emergency pause (admin only)
    EmergencyPause {},
    /// Withdraw treasury funds (admin only)
    WithdrawTreasury {
        amount: Uint128,
        recipient: String,
    },
    /// Initialize or update player stats
    UpdatePlayerStats {
        games_played: u64,
        total_wagered: Uint128,
        total_won: Uint128,
    },
    /// Create a tournament
    CreateTournament {
        entry_fee: Uint128,
        max_players: u32,
        start_time: u64,
        duration: u64,
    },
    /// Join a tournament
    JoinTournament {
        tournament_id: u64,
    },
    /// Finalize a tournament
    FinalizeTournament {
        tournament_id: u64,
    },
}

#[cw_serde]
#[derive(QueryResponses)]
pub enum QueryMsg {
    /// Get casino configuration
    #[returns(ConfigResponse)]
    Config {},
    /// Get game details
    #[returns(GameResponse)]
    Game { game_id: u64 },
    /// Get player statistics
    #[returns(PlayerStatsResponse)]
    PlayerStats { player: String },
    /// Get tournament details
    #[returns(TournamentResponse)]
    Tournament { tournament_id: u64 },
    /// Get casino statistics
    #[returns(CasinoStatsResponse)]
    CasinoStats {},
}

// Response types
#[cw_serde]
pub struct ConfigResponse {
    pub admin: Addr,
    pub house_edge: u16,
    pub min_bet: Uint128,
    pub max_bet: Uint128,
    pub treasury_fee: u16,
    pub is_active: bool,
    pub treasury_balance: Uint128,
}

#[cw_serde]
pub struct GameResponse {
    pub id: u64,
    pub player: Addr,
    pub game_type: GameType,
    pub bet_amount: Uint128,
    pub prediction: Vec<u8>,
    pub result: Option<Vec<u8>>,
    pub payout: Option<Uint128>,
    pub status: GameStatus,
    pub client_seed: String,
    pub server_seed_hash: String,
    pub created_at: u64,
}

#[cw_serde]
pub struct PlayerStatsResponse {
    pub player: Addr,
    pub games_played: u64,
    pub total_wagered: Uint128,
    pub total_won: Uint128,
    pub net_profit: i128,
}

#[cw_serde]
pub struct TournamentResponse {
    pub id: u64,
    pub entry_fee: Uint128,
    pub max_players: u32,
    pub current_players: u32,
    pub start_time: u64,
    pub duration: u64,
    pub is_active: bool,
    pub prize_pool: Uint128,
}

#[cw_serde]
pub struct CasinoStatsResponse {
    pub total_games: u64,
    pub total_wagered: Uint128,
    pub total_payouts: Uint128,
    pub treasury_balance: Uint128,
    pub house_profit: Uint128,
}

// Enums
#[cw_serde]
pub enum GameType {
    CoinFlip,
    Dice,
    Slots,
    Blackjack,
    Roulette,
}

#[cw_serde]
pub enum GameStatus {
    Pending,
    Resolved,
    Claimed,
    Cancelled,
}
