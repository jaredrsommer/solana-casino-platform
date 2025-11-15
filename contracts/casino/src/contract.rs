use cosmwasm_std::{
    entry_point, to_json_binary, Binary, Deps, DepsMut, Env, MessageInfo,
    Response, StdResult, Uint128, BankMsg, Coin, Addr,
};
use cw2::set_contract_version;

use crate::error::ContractError;
use crate::msg::{ExecuteMsg, InstantiateMsg, QueryMsg, ConfigResponse, GameStatus};
use crate::state::{
    Config, Game, PlayerStats, CasinoStats, CONFIG, GAME_COUNTER, GAMES,
    PLAYER_STATS, CASINO_STATS, TREASURY_BALANCE,
};

const CONTRACT_NAME: &str = "crates.io:casino";
const CONTRACT_VERSION: &str = env!("CARGO_PKG_VERSION");

#[entry_point]
pub fn instantiate(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    msg: InstantiateMsg,
) -> Result<Response, ContractError> {
    set_contract_version(deps.storage, CONTRACT_NAME, CONTRACT_VERSION)?;

    if msg.house_edge > 10000 {
        return Err(ContractError::InvalidHouseEdge {});
    }

    let config = Config {
        admin: info.sender.clone(),
        house_edge: msg.house_edge,
        min_bet: msg.min_bet,
        max_bet: msg.max_bet,
        treasury_fee: msg.treasury_fee,
        is_active: true,
    };

    CONFIG.save(deps.storage, &config)?;
    GAME_COUNTER.save(deps.storage, &0)?;
    TREASURY_BALANCE.save(deps.storage, &Uint128::zero())?;

    let casino_stats = CasinoStats {
        total_games: 0,
        total_wagered: Uint128::zero(),
        total_payouts: Uint128::zero(),
        house_profit: Uint128::zero(),
    };
    CASINO_STATS.save(deps.storage, &casino_stats)?;

    Ok(Response::new()
        .add_attribute("method", "instantiate")
        .add_attribute("admin", info.sender)
        .add_attribute("house_edge", msg.house_edge.to_string()))
}

#[entry_point]
pub fn execute(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    msg: ExecuteMsg,
) -> Result<Response, ContractError> {
    match msg {
        ExecuteMsg::CreateGame {
            game_type,
            bet_amount,
            prediction,
            client_seed,
        } => execute_create_game(deps, env, info, game_type, bet_amount, prediction, client_seed),
        ExecuteMsg::ResolveGame {
            game_id,
            server_seed,
            nonce,
        } => execute_resolve_game(deps, env, info, game_id, server_seed, nonce),
        ExecuteMsg::ClaimWinnings { game_id } => execute_claim_winnings(deps, env, info, game_id),
        ExecuteMsg::UpdateConfig {
            house_edge,
            min_bet,
            max_bet,
            is_active,
        } => execute_update_config(deps, info, house_edge, min_bet, max_bet, is_active),
        ExecuteMsg::EmergencyPause {} => execute_emergency_pause(deps, info),
        ExecuteMsg::WithdrawTreasury { amount, recipient } => {
            execute_withdraw_treasury(deps, info, amount, recipient)
        }
        _ => Err(ContractError::Unauthorized {}),
    }
}

pub fn execute_create_game(
    deps: DepsMut,
    env: Env,
    info: MessageInfo,
    game_type: crate::msg::GameType,
    bet_amount: Uint128,
    prediction: Vec<u8>,
    client_seed: String,
) -> Result<Response, ContractError> {
    let config = CONFIG.load(deps.storage)?;

    if !config.is_active {
        return Err(ContractError::CasinoPaused {});
    }

    if bet_amount < config.min_bet || bet_amount > config.max_bet {
        return Err(ContractError::InvalidBetAmount {});
    }

    // Check if sufficient funds were sent
    let sent_amount = info
        .funds
        .iter()
        .find(|c| c.denom == "ucore")
        .map(|c| c.amount)
        .unwrap_or_else(Uint128::zero);

    if sent_amount < bet_amount {
        return Err(ContractError::InsufficientFunds {});
    }

    // Generate server seed hash
    let server_seed_hash = format!("hash_{}", env.block.time.seconds());

    // Increment game counter
    let game_id = GAME_COUNTER.load(deps.storage)? + 1;
    GAME_COUNTER.save(deps.storage, &game_id)?;

    // Create game
    let game = Game {
        id: game_id,
        player: info.sender.clone(),
        game_type,
        bet_amount,
        prediction,
        result: None,
        payout: None,
        status: GameStatus::Pending,
        client_seed,
        server_seed_hash,
        nonce: None,
        created_at: env.block.time.seconds(),
        resolved_at: None,
    };

    GAMES.save(deps.storage, game_id, &game)?;

    // Update treasury
    let treasury = TREASURY_BALANCE.load(deps.storage)?;
    TREASURY_BALANCE.save(deps.storage, &(treasury + bet_amount))?;

    Ok(Response::new()
        .add_attribute("method", "create_game")
        .add_attribute("game_id", game_id.to_string())
        .add_attribute("player", info.sender)
        .add_attribute("bet_amount", bet_amount))
}

pub fn execute_resolve_game(
    _deps: DepsMut,
    _env: Env,
    _info: MessageInfo,
    _game_id: u64,
    _server_seed: String,
    _nonce: u64,
) -> Result<Response, ContractError> {
    // Placeholder - implement game resolution logic
    Ok(Response::new().add_attribute("method", "resolve_game"))
}

pub fn execute_claim_winnings(
    _deps: DepsMut,
    _env: Env,
    _info: MessageInfo,
    _game_id: u64,
) -> Result<Response, ContractError> {
    // Placeholder - implement claim winnings logic
    Ok(Response::new().add_attribute("method", "claim_winnings"))
}

pub fn execute_update_config(
    deps: DepsMut,
    info: MessageInfo,
    house_edge: Option<u16>,
    min_bet: Option<Uint128>,
    max_bet: Option<Uint128>,
    is_active: Option<bool>,
) -> Result<Response, ContractError> {
    let mut config = CONFIG.load(deps.storage)?;

    if info.sender != config.admin {
        return Err(ContractError::Unauthorized {});
    }

    if let Some(edge) = house_edge {
        if edge > 10000 {
            return Err(ContractError::InvalidHouseEdge {});
        }
        config.house_edge = edge;
    }

    if let Some(min) = min_bet {
        config.min_bet = min;
    }

    if let Some(max) = max_bet {
        config.max_bet = max;
    }

    if let Some(active) = is_active {
        config.is_active = active;
    }

    CONFIG.save(deps.storage, &config)?;

    Ok(Response::new().add_attribute("method", "update_config"))
}

pub fn execute_emergency_pause(deps: DepsMut, info: MessageInfo) -> Result<Response, ContractError> {
    let mut config = CONFIG.load(deps.storage)?;

    if info.sender != config.admin {
        return Err(ContractError::Unauthorized {});
    }

    config.is_active = false;
    CONFIG.save(deps.storage, &config)?;

    Ok(Response::new().add_attribute("method", "emergency_pause"))
}

pub fn execute_withdraw_treasury(
    deps: DepsMut,
    info: MessageInfo,
    amount: Uint128,
    recipient: String,
) -> Result<Response, ContractError> {
    let config = CONFIG.load(deps.storage)?;

    if info.sender != config.admin {
        return Err(ContractError::Unauthorized {});
    }

    let treasury = TREASURY_BALANCE.load(deps.storage)?;

    if amount > treasury {
        return Err(ContractError::InsufficientTreasury {});
    }

    TREASURY_BALANCE.save(deps.storage, &(treasury - amount))?;

    let recipient_addr = deps.api.addr_validate(&recipient)?;

    let msg = BankMsg::Send {
        to_address: recipient_addr.to_string(),
        amount: vec![Coin {
            denom: "ucore".to_string(),
            amount,
        }],
    };

    Ok(Response::new()
        .add_message(msg)
        .add_attribute("method", "withdraw_treasury")
        .add_attribute("amount", amount)
        .add_attribute("recipient", recipient))
}

#[entry_point]
pub fn query(deps: Deps, _env: Env, msg: QueryMsg) -> StdResult<Binary> {
    match msg {
        QueryMsg::Config {} => to_json_binary(&query_config(deps)?),
        QueryMsg::Game { game_id } => to_json_binary(&query_game(deps, game_id)?),
        _ => to_json_binary(&"Query not implemented"),
    }
}

fn query_config(deps: Deps) -> StdResult<ConfigResponse> {
    let config = CONFIG.load(deps.storage)?;
    let treasury = TREASURY_BALANCE.load(deps.storage)?;

    Ok(ConfigResponse {
        admin: config.admin,
        house_edge: config.house_edge,
        min_bet: config.min_bet,
        max_bet: config.max_bet,
        treasury_fee: config.treasury_fee,
        is_active: config.is_active,
        treasury_balance: treasury,
    })
}

fn query_game(deps: Deps, game_id: u64) -> StdResult<crate::msg::GameResponse> {
    let game = GAMES.load(deps.storage, game_id)?;

    Ok(crate::msg::GameResponse {
        id: game.id,
        player: game.player,
        game_type: game.game_type,
        bet_amount: game.bet_amount,
        prediction: game.prediction,
        result: game.result,
        payout: game.payout,
        status: game.status,
        client_seed: game.client_seed,
        server_seed_hash: game.server_seed_hash,
        created_at: game.created_at,
    })
}
