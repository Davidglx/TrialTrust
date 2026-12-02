#![cfg_attr(target_arch = "wasm32", no_std)]

use concordium_std::*;

#[derive(Serialize, SchemaType, Clone, Copy, PartialEq, Eq)]
pub struct Registration {
    pub signing_key: [u8; 32],
    pub card_hash: [u8; 32],
}

#[derive(Serialize, SchemaType)]
pub struct Verification {
    pub owner: AccountAddress,
    pub registration: Registration,
}

#[derive(Serialize)]
struct Record {
    registration: Registration,
    active: bool,
}

#[derive(Serial, DeserialWithState)]
#[concordium(state_parameter = "S")]
struct State<S: HasStateApi> {
    records: StateMap<AccountAddress, Record, S>,
}

#[derive(Serialize, Reject, SchemaType)]
enum RegistryError {
    InvalidParameter,
    AccountSenderRequired,
    AlreadyRegistered,
    Unregistered,
    Revoked,
    EmptyBinding,
}

fn canonical_account(mut account: AccountAddress) -> AccountAddress {
    // Concordium account aliases differ only in the final three bytes.
    account.0[29..].fill(0);
    account
}

fn owner(ctx: &ReceiveContext) -> Result<AccountAddress, RegistryError> {
    match ctx.sender() {
        Address::Account(account) => Ok(canonical_account(account)),
        Address::Contract(_) => Err(RegistryError::AccountSenderRequired),
    }
}

fn registration(ctx: &ReceiveContext) -> Result<Registration, RegistryError> {
    let mut cursor = ctx.parameter_cursor();
    ensure!(cursor.size() == 64, RegistryError::InvalidParameter);
    let value: Registration = cursor.get().map_err(|_| RegistryError::InvalidParameter)?;
    ensure!(
        value.signing_key != [0; 32] && value.card_hash != [0; 32],
        RegistryError::EmptyBinding
    );
    Ok(value)
}

#[init(contract = "trialtrust_registry")]
fn init(_ctx: &InitContext, builder: &mut StateBuilder) -> InitResult<State<StateApi>> {
    Ok(State {
        records: builder.new_map(),
    })
}

#[receive(
    contract = "trialtrust_registry",
    name = "register",
    parameter = "Registration",
    error = "RegistryError",
    mutable
)]
fn register(ctx: &ReceiveContext, host: &mut Host<State<StateApi>>) -> Result<(), RegistryError> {
    let owner = owner(ctx)?;
    let registration = registration(ctx)?;
    let records = &mut host.state_mut().records;
    ensure!(
        records.get(&owner).is_none(),
        RegistryError::AlreadyRegistered
    );
    let _ = records.insert(
        owner,
        Record {
            registration,
            active: true,
        },
    );
    Ok(())
}

#[receive(
    contract = "trialtrust_registry",
    name = "rotate",
    parameter = "Registration",
    error = "RegistryError",
    mutable
)]
fn rotate(ctx: &ReceiveContext, host: &mut Host<State<StateApi>>) -> Result<(), RegistryError> {
    let owner = owner(ctx)?;
    let registration = registration(ctx)?;
    let mut record = host
        .state_mut()
        .records
        .get_mut(&owner)
        .ok_or(RegistryError::Unregistered)?;
    ensure!(record.active, RegistryError::Revoked);
    record.registration = registration;
    Ok(())
}

#[receive(
    contract = "trialtrust_registry",
    name = "revoke",
    error = "RegistryError",
    mutable
)]
fn revoke(ctx: &ReceiveContext, host: &mut Host<State<StateApi>>) -> Result<(), RegistryError> {
    let owner = owner(ctx)?;
    ensure!(
        ctx.parameter_cursor().size() == 0,
        RegistryError::InvalidParameter
    );
    let mut record = host
        .state_mut()
        .records
        .get_mut(&owner)
        .ok_or(RegistryError::Unregistered)?;
    ensure!(record.active, RegistryError::Revoked);
    record.active = false;
    Ok(())
}

#[receive(
    contract = "trialtrust_registry",
    name = "verify",
    parameter = "Verification",
    return_value = "bool",
    error = "RegistryError"
)]
fn verify(ctx: &ReceiveContext, host: &Host<State<StateApi>>) -> Result<bool, RegistryError> {
    let mut cursor = ctx.parameter_cursor();
    ensure!(cursor.size() == 96, RegistryError::InvalidParameter);
    let request: Verification = cursor.get().map_err(|_| RegistryError::InvalidParameter)?;
    let owner = canonical_account(request.owner);
    Ok(host
        .state()
        .records
        .get(&owner)
        .is_some_and(|record| record.active && record.registration == request.registration))
}
