use cosmwasm_schema::cw_serde;
use cosmwasm_std::{Addr, Uint128};
use cw_storage_plus::{Item, Map};
use crate::msg::{GameType, GameStatus};

#[cw_serde]
pub struct Config {
    pub admin: Addr,
    pub house_edge: u16,
    pub min_bet: Uint128,
    pub max_bet: Uint128,
    pub treasury_fee: u16,
    pub is_active: bool,
}

#[cw_serde]
pub struct Game {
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
    pub nonce: Option<u64>,
    pub created_at: u64,
    pub resolved_at: Option<u64>,
}

#[cw_serde]
pub struct PlayerStats {
    pub player: Addr,
    pub games_played: u64,
    pub total_wagered: Uint128,
    pub total_won: Uint128,
}

#[cw_serde]
pub struct Tournament {
    pub id: u64,
    pub creator: Addr,
    pub entry_fee: Uint128,
    pub max_players: u32,
    pub players: Vec<Addr>,
    pub start_time: u64,
    pub duration: u64,
    pub is_active: bool,
    pub prize_pool: Uint128,
}

#[cw_serde]
pub struct CasinoStats {
    pub total_games: u64,
    pub total_wagered: Uint128,
    pub total_payouts: Uint128,
    pub house_profit: Uint128,
}

// Storage
pub const CONFIG: Item<Config> = Item::new("config");
pub const GAME_COUNTER: Item<u64> = Item::new("game_counter");
pub const GAMES: Map<u64, Game> = Map::new("games");
pub const PLAYER_STATS: Map<&Addr, PlayerStats> = Map::new("player_stats");
pub const TOURNAMENT_COUNTER: Item<u64> = Item::new("tournament_counter");
pub const TOURNAMENTS: Map<u64, Tournament> = Map::new("tournaments");
pub const CASINO_STATS: Item<CasinoStats> = Item::new("casino_stats");
pub const TREASURY_BALANCE: Item<Uint128> = Item::new("treasury_balance");
