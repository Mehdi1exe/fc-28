#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "FootballPlayer.generated.h"

class AFootballBall;
class UCameraComponent;
class USpringArmComponent;
class UStaticMeshComponent;

UCLASS()
class FC28_API AFootballPlayer : public ACharacter
{
    GENERATED_BODY()

public:
    AFootballPlayer();
    virtual void Tick(float DeltaSeconds) override;
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;

    void InitializePlayer(bool bInBlueTeam, bool bInAIPlayer, bool bInChasesBall,
                          AFootballBall* InBall, const FVector& InHomeLocation);

protected:
    void MoveForward(float Value);
    void MoveRight(float Value);
    void TurnCamera(float Value);
    void LookCamera(float Value);
    void StartSprint();
    void StopSprint();
    void PassBall();
    void ShootBall();
    void TackleBall();
    void KickNearbyBall(float Strength, float Lift);
    void ApplyTeamAppearance();

    UPROPERTY(VisibleAnywhere, Category="Camera")
    TObjectPtr<USpringArmComponent> CameraBoom;

    UPROPERTY(VisibleAnywhere, Category="Camera")
    TObjectPtr<UCameraComponent> FollowCamera;

    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> TorsoMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> HeadMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> HairMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> LeftArmMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> RightArmMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> LeftLegMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> RightLegMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> LeftBootMesh;
    UPROPERTY(VisibleAnywhere, Category="Visual")
    TObjectPtr<UStaticMeshComponent> RightBootMesh;

    UPROPERTY()
    TObjectPtr<AFootballBall> MatchBall;

    UPROPERTY()
    FVector HomeLocation = FVector::ZeroVector;

    UPROPERTY()
    bool bBlueTeam = true;
    UPROPERTY()
    bool bAIPlayer = false;
    UPROPERTY()
    bool bChasesBall = false;
};
